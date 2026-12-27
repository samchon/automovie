import type { IAutoMovieResolvedFrame, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { drawTurningChain } from "../test/drawTurningChain";
import type { IMeasureSpan } from "./IMeasureSpan";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import type { ITrackReader } from "./ITrackReader";
import { boundNumber } from "./boundNumber";
import { halveMeasure } from "./halveMeasure";
import { sourceTrack } from "./sourceTrack";

const WORLD: IAutoMovieResolvedFrame = {
  type: "fixed", body: -1, link: -1, site: -1,
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const between = { from: WORLD, to: WORLD } as const;

function drawing(seed: number): () => number {
  let state: number = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** A wheel about `+Y` that turns by `turn` radians per second, while its middle goes round with its rim. */
function wheel(turn: number, radius: number, lean: number = 0): ITrack {
  const { cos, sin } = AutoMovieGeometryMath;
  const read = (second: number): ITrackEnd => {
    const [c, s] = [cos(turn * second), sin(turn * second)];
    const [u, v] = [cos(lean), sin(lean)];
    // Its first axis leans out of the plane of the wheel by `lean`.
    return {
      place: Float64Array.of(radius * c, 0, -radius * s),
      placeRate: Float64Array.of(-radius * turn * s, 0, -radius * turn * c),
      axes: Float64Array.of(u * c, v, -u * s, -v * c, u, v * s, s, 0, c),
      axesRate: Float64Array.of(-u * turn * s, 0, -u * turn * c, v * turn * s, 0, v * turn * c, turn * c, 0, -turn * s),
    };
  };
  return { cuts: [], read };
}

const known = (spans: readonly IMeasureSpan[]) =>
  spans.map(({ interval, value }) => {
    if (value.type === "open") throw new Error(value.missing);
    return { ...interval, ...value };
  });

describe("The measures of two frames", (): void => {
  const readers: Readonly<Record<string, ITrackReader>> = {
    distance: { type: "distance", ...between, along: null },
    along: { type: "distance", ...between, along: { x: 0.6, y: 0, z: -0.8 } },
    angle: { type: "angle", ...between, axisA: X, axisB: { x: 0, y: 0.6, z: 0.8 }, about: null },
    signed: { type: "angle", ...between, axisA: X, axisB: { x: 0, y: 0.6, z: 0.8 }, about: Y },
  };

  test("a rate is how the value and the first rate change, on chains of any size", (): void => {
    const draw = drawing(3);
    const [step, second] = [1e-5, 0.3];
    for (let run: number = 0; run < 6; ++run) {
      const size: number = AutoMovieGeometryMath.pow(10, 4 * draw() - 2);
      const track: ITrack = { cuts: [], ...drawTurningChain(draw, 1 + Math.floor(5 * draw()), size) };
      for (const [name, reader] of Object.entries(readers))
        for (const order of [1, 2] as const) {
          const at = (of: 0 | 1 | 2, when: number): number => {
            const one = sourceTrack(track, reader, of, "m", null, 1e-3).read(when, "right");
            assert.ok(one.type === "range");
            return one.first;
          };
          const change: number = at(order === 1 ? 0 : 1, second + step) - at(order === 1 ? 0 : 1, second - step);
          // Two readings of a turn do not know whether it went round between them.
          const slope: number = (name === "signed" && order === 1 ? change - 360 * Math.round(change / 360) : change) / (2 * step);
          const scale: number = Math.max(Math.abs(slope), name === "distance" || name === "along" ? size : 180);
          assert.ok(Math.abs(at(order, second) - slope) < 1e-3 * scale, `${name} ${order} ${size}`);
        }
    }
  });

  test("a distant origin cannot turn uniform motion into acceleration", () => {
    const rest = wheel(0, 0).read(0, "right") as ITrackEnd;
    for (const origin of [0, 1_099_511_627_776, -(1_099_511_627_776)]) {
      const seen: string[] = [];
      const track: ITrack = {
        cuts: [0, 1, 2],
        read: (second, side) => {
          seen.push(`${second}/${side}`);
          // Constant speed to the cut, then a displacement of 2t² + t³ beyond it.
          const t = Math.max(0, second - 1);
          return {
            ...rest,
            place: Float64Array.of(origin + 0.1 * second + (2 + t) * t * t, 0, 0),
            placeRate: Float64Array.of(0.1 + (4 + 3 * t) * t, 0, 0),
          };
        },
      };
      const source = sourceTrack(track, { type: "distance", ...between, along: X }, 2, "m/s2", null, 1 / 256);
      for (const [second, side, expected] of [
        [0, "right", 0], [2, "left", 10], [1, "left", 0],
        [1, "right", 4], [1.5, "right", 7], [0, "right", 0],
      ] as const) {
        const result = source.read(second, side);
        assert.ok(result.type === "range");
        assert.ok(Math.abs(result.first - expected) < 1e-10, `${origin} at ${second} ${side}: ${result.first}`);
      }
      assert.equal(seen.length, 15);
      assert.equal(new Set(seen).size, seen.length);
    }
  });

  test("track requests distinguish both signs of zero on both sides", () => {
    const rest = wheel(0, 0).read(0, "right") as ITrackEnd;
    let calls = 0;
    const source = sourceTrack({
      cuts: [],
      read: (second, side) => {
        ++calls;
        return { ...rest, place: Float64Array.of((Object.is(second, -0) ? 2 : 4) + (side === "left" ? 1 : 0), 0, 0) };
      },
    }, { type: "distance", ...between, along: X }, 0, "m", null, 1 / 256);
    for (const [second, side, expected] of [
      [-0, "right", 2], [0, "left", 5], [-0, "left", 3],
      [0, "right", 4], [0, "left", 5], [-0, "right", 2],
    ] as const) {
      const result = source.read(second, side);
      assert.ok(result.type === "range" && result.first === expected);
    }
    assert.equal(calls, 4);
  });

  test("a second rate beside a cut reads its own side of it", (): void => {
    // The place is at rest up to 1 s and falls from there on.
    const track: ITrack = {
      cuts: [1],
      read: (second, side) => {
        const fallen: number = second > 1 || (second === 1 && side === "right") ? second - 1 : 0;
        return { ...(wheel(0, 0).read(0, "right") as ITrackEnd), place: Float64Array.of(-5 * fallen * fallen, 0, 0), placeRate: Float64Array.of(-10 * fallen, 0, 0) };
      },
    };
    const gain = sourceTrack(track, { type: "distance", ...between, along: X }, 2, "m/s2", null, 1e-3);
    for (const [second, side, wanted] of [[1, "left", 0], [0.9999, "right", 0], [1, "right", -10], [1.0001, "left", -10]] as const) {
      const one = gain.read(second, side);
      assert.ok(one.type === "range" && Math.abs(one.first - wanted) < 1e-6, `${second} ${side}`);
    }
  });

  test("a wheel counts all its turns, slow or with many of them between two readings", (): void => {
    const reader: ITrackReader = { type: "angle", ...between, axisA: X, axisB: X, about: Y };
    for (const degrees of [1000, 36000, -36000]) {
      const spans = known(halveMeasure(sourceTrack(wheel((degrees * Math.PI) / 180, 0.4), reader, 0, "deg", null, 1e-3), { start: 0, end: 1 }, null, 1, 1e-3));
      assert.ok(Math.abs(spans.at(-1)!.last - degrees) < 1e-6);
      assert.ok(spans.every(({ by }) => by === "samples"));
    }
  });

  test("no second is read twice from the same side, however often a span is halved", (): void => {
    for (const order of [0, 1, 2] as const) {
      const asked: string[] = [];
      const { cuts, read } = wheel(1, 0.4);
      const track: ITrack = { cuts, read: (second, side) => { asked.push(`${second}/${side}`); return read(second, side); } };
      const source = sourceTrack(track, { type: "distance", ...between, along: X }, order, "m", null, 1e-3);
      halveMeasure(source, { start: 0, end: 1 }, { least: null, most: boundNumber(0.3), tolerance: 0 }, 1e-3, 1e-3);
      assert.ok(asked.length > 0);
      assert.equal(asked.length, new Set(asked).size);
    }
  });

  test("curve interval witnesses of a rotating link stay sampled under a linear clock", () => {
    const track: ITrack = wheel(2 * Math.PI, 1);
    let reads: number = 0;
    const source = sourceTrack({
      cuts: [],
      read(second, side) {
        ++reads;
        return track.read(second, side);
      },
    }, { type: "distance", ...between, along: X }, 0, "m", null, 0.001);
    for (const least of [-1, 0, -1]) {
      const spans = halveMeasure(source, { start: 0, end: 1 }, {
        least: boundNumber(least), most: null, tolerance: 0,
      }, 0.01, 0.001, true);
      assert.ok(spans.every(({ value }) => value.type === "range" && value.by === "samples"));
      const samples = known(spans);
      assert.equal(samples[0]!.first, 1);
      assert.equal(samples.at(-1)!.last, 1);
      assert.equal(Math.min(...samples.map((one) => one.least)), -1);
      assert.equal(spans.some(({ keeps }) => keeps === false), least === 0);
      if (least === -1) assert.ok(spans.every(({ keeps }) => keeps === true));
    }
    const prepared: number = reads;
    assert.ok(prepared >= 31);
    const opposite = source.read(0.5, "right");
    assert.ok(opposite.type === "range" && opposite.first === -1);
    assert.equal(reads, prepared);
  });

  test("a point on a turning wheel has the speed radius times turn", (): void => {
    const track: ITrack = wheel(3, 0.4);
    const speed = sourceTrack(track, { type: "speed", ...between, turning: false, want: { x: 0, y: 0, z: 0 } }, 0, "m/s", null, 1e-3).read(0.7, "right");
    assert.ok(speed.type === "range" && Math.abs(speed.first - 1.2) < 1e-12);
    const rate = known(halveMeasure(sourceTrack(track, { type: "angle", ...between, axisA: X, axisB: X, about: Y }, 1, "deg/s", null, 1e-3), { start: 0, end: 1 }, null, 1, 1e-3));
    const wanted: number = (3 * 180) / Math.PI;
    assert.ok(rate.every(({ least, most }) => least >= wanted - 1e-9 && most <= wanted + 1e-9));
  });

  test("an axis that is parallel to the counted one has no signed angle", (): void => {
    const source = sourceTrack(wheel(3, 0.4, Math.PI / 2), { type: "angle", ...between, axisA: X, axisB: X, about: Y }, 0, "deg", null, 1e-3);
    const spans = halveMeasure(source, { start: 0, end: 0.1 }, null, 1, 0.01);
    assert.ok(spans.every(({ value }) => value.type === "open" && value.missing.length > 0));
  });

  test("a component of a turn goes on beyond half a turn", (): void => {
    const turn: number = (200 * Math.PI) / 180;
    const spans = known(halveMeasure(sourceTrack(wheel(turn, 0), { type: "direction", ...between, direction: "turnY", surfaces: -1 }, 0, "deg", null, 1e-3), { start: 0, end: 1 }, null, 2, 1e-3));
    assert.ok(Math.abs(spans.at(-1)!.last - 200) < 1e-6);
  });

  test("a question ends where its answer is known, and at the second at which it changes", (): void => {
    const source = sourceTrack(wheel(1, 0.4), { type: "distance", ...between, along: X }, 0, "m", null, 1e-3);
    const ask = (most: number) => halveMeasure(source, { start: 0, end: 1 }, { least: null, most: boundNumber(most), tolerance: 0 }, 1e-4, 1e-4);
    const far = ask(1);
    assert.ok(far.length === 1 && far[0]!.keeps === true);
    // The rim passes 0.3 m where the cosine of its angle is 0.75.
    const passes: number = AutoMovieGeometryMath.atan2(Math.sqrt(1 - 0.75 * 0.75), 0.75);
    const near = ask(0.3).find(({ keeps }) => keeps === true)!;
    assert.ok(Math.abs(near.interval.start - passes) <= 2e-4);
    // Both ends keep a bound that the middle of the way does not.
    const round = halveMeasure(source, { start: 0, end: 2 * Math.PI }, { least: boundNumber(-0.3), most: null, tolerance: 0 }, 1e-4, 1e-4);
    const missed = round.filter(({ keeps }) => keeps === false);
    assert.ok(Math.abs(missed[0]!.interval.start - (Math.PI - passes)) <= 2e-4);
    assert.ok(Math.abs(missed.at(-1)!.interval.end - (Math.PI + passes)) <= 2e-4);
  });
});
