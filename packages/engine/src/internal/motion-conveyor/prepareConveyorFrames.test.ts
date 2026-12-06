import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IConveyorSegmentLookup } from "./IConveyorSegmentLookup";
import type { ISegment } from "./ISegment";
import { prepareConveyorFrames } from "./prepareConveyorFrames";
import { prepareConveyorSegmentLookup } from "./prepareConveyorSegmentLookup";

/**
 * An escalator profile in the YZ plane, 22 m around: a 1 m lower landing, a
 * 3-4-5 incline, a 1 m upper landing, a 3-4-5 descent and a 10 m return. Each
 * segment carries its own rotation tag.
 */
const SEGMENTS: readonly ISegment[] = [
  segment(0, 1, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, 1),
  segment(1, 5, { x: 0, y: 0, z: 1 }, { x: 0, y: 3, z: 4 }, 0.8),
  segment(6, 1, { x: 0, y: 3, z: 5 }, { x: 0, y: 0, z: 1 }, 0.6),
  segment(7, 5, { x: 0, y: 3, z: 6 }, { x: 0, y: -3, z: 4 }, 0),
  segment(12, 10, { x: 0, y: 0, z: 10 }, { x: 0, y: 0, z: -10 }, -0.6),
];
const LENGTH: number = 22;

describe("prepareConveyorFrames", () => {
  test("reads every station bit for bit as its own frame does, across the seam and backward", () => {
    const { frame, prepareStations } = prepare((t: number): number => t);
    for (const stations of [
      spaced(9),
      // Stations on segment starts take the outgoing segment.
      [0, 1, 6, 7, 12],
      // Stations near the end straddle the seam after any forward travel.
      [0.5, 20.75, 21.5, 21.999999999999996],
    ]) {
      const read: (t: number) => readonly IAutoMovieTransform[] = prepareStations(stations);
      for (const t of [0, 0.6 * LENGTH, 13.25, -7.3, -21.9, LENGTH, 3e5 + 0.1, -1e-20])
        assert.deepEqual(read(t), stations.map((station: number) => frame(station)(t)));
    }
  });

  test("wraps a station that rounds onto the loop's end to its first vertex", () => {
    const { frame, prepareStations } = prepare((t: number): number => t);
    // 0 - 1e-20 reduces to 22 - 1e-20, which rounds to 22 and so wraps to 0.
    assert.deepEqual(frame(0)(-1e-20).translation, { x: 0, y: 0, z: 0 });
    assert.deepEqual(prepareStations([0, 11])(-1e-20)[0]!.translation, { x: 0, y: 0, z: 0 });
  });

  test("reads hundreds of stations on five segments as their own frames do", () => {
    const { frame, prepareStations } = prepare((t: number): number => 1.7 * t);
    const stations: readonly number[] = spaced(400);
    const read: (t: number) => readonly IAutoMovieTransform[] = prepareStations(stations);
    for (const t of [0, 0.31, 9.9, -4.4])
      assert.deepEqual(read(t), stations.map((station: number) => frame(station)(t)));
  });

  test("reads the travel once, searches once and visits each station and segment at most once", () => {
    const count = { travel: 0, find: 0, probes: 0, visits: 0 };
    const start = (index: number): number => {
      ++count.visits;
      return SEGMENTS[index]!.start;
    };
    const lookup: IConveyorSegmentLookup = prepareConveyorSegmentLookup(SEGMENTS.length, start);
    const counted: IConveyorSegmentLookup = {
      find: (station: number): number => {
        ++count.find;
        const before: number = count.visits;
        const index: number = lookup.find(station);
        count.probes += count.visits - before;
        return index;
      },
      advance: lookup.advance,
    };
    const { frame, prepareStations } = prepareConveyorFrames({
      segments: SEGMENTS,
      length: LENGTH,
      travel: (t: number): number => {
        ++count.travel;
        return t;
      },
      lookup: counted,
    });
    const stations: readonly number[] = spaced(400);
    const read: (t: number) => readonly IAutoMovieTransform[] = prepareStations(stations);
    for (const t of [0, 0.6 * LENGTH, -7.3]) {
      Object.assign(count, { travel: 0, find: 0, probes: 0, visits: 0 });
      read(t);
      assert.deepEqual([count.travel, count.find], [1, 1]);
      assert.ok(count.visits - count.probes <= stations.length + SEGMENTS.length);

      // Each station's own frame pays one travel read and one search.
      Object.assign(count, { travel: 0, find: 0, probes: 0, visits: 0 });
      for (const station of stations) frame(station)(t);
      assert.deepEqual([count.travel, count.find], [stations.length, stations.length]);
    }
  });

  test("reads no travel for no stations", () => {
    let reads: number = 0;
    const { prepareStations } = prepare((t: number): number => {
      ++reads;
      return t;
    });
    assert.deepEqual(prepareStations([])(1), []);
    assert.equal(reads, 0);
  });
});

function prepare(travel: (t: number) => number) {
  return prepareConveyorFrames({
    segments: SEGMENTS,
    length: LENGTH,
    travel,
    lookup: prepareConveyorSegmentLookup(
      SEGMENTS.length,
      (index: number): number => SEGMENTS[index]!.start,
    ),
  });
}

/** `count` stations equally spaced around the loop from zero. */
function spaced(count: number): readonly number[] {
  return Array.from({ length: count }, (_: unknown, i: number): number => (LENGTH * i) / count);
}

/** A segment whose rotation tag turns about X by a cosine of `w`. */
function segment(
  start: number,
  span: number,
  origin: ISegment["origin"],
  step: ISegment["step"],
  w: number,
): ISegment {
  return { start, span, origin, step, rotation: { x: Math.sqrt(1 - w * w), y: 0, z: 0, w } };
}
