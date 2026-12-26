import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStagingMeeting } from "@automovie/interface";
import { AutoMoviePhysicsClearance, AutoMoviePhysicsClearanceReading, AutoMoviePhysicsImpact } from "@automovie/physics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { viewPieces } from "../motion-measuring/viewPieces";
import { impactsAt } from "../strike-resolving/impactsAt";
import { strikesAt } from "../strike-resolving/strikesAt";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { boundApartLinks } from "./boundApartLinks";
import { measureClearances } from "./measureClearances";
import { openContext } from "./openContext";
import { preparePairTable } from "./preparePairTable";

/** The moving link has a site on its upper face. Its other links pass well clear of the target. */
function rigOf(id: string, count: number, y: number): IAutoMovieRig {
  const base = createBlockRig({
    id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2,
    sites: [{ id: "face", frame: { ...TRIAL_ORIGIN, position: { x: 0, y, z: 0 } } }],
  });
  const root = base.links[0]!;
  const links = Array.from({ length: count }, (_, i) => ({
    ...root, id: `side${i}`, solids: root.solids.map((solid) => ({ ...solid, id: `solid${i}` })),
  }));
  return {
    ...base, links: [root, ...links],
    joints: links.map((link, i) => ({
      id: `slide${i}`, parent: root.id, child: link.id,
      frame: { ...TRIAL_ORIGIN, position: { x: 2 + i, y: 0, z: 0 } },
      motion: { type: "axes", axes: [{
        id: "distance", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0,
      }] },
    })),
  };
}

function countStrike(count: number, named: boolean, type: "solid" | "pass") {
  const side = (body: string): IAutoMovieStagingMeeting["a"] => ({
    bodies: [body], ...(named ? { only: [{ body, part: `${body}Body` }] } : {}),
  });
  const { staging, schedule, motion } = playStated({
    end: 1, bodies: [
      { id: "one", rig: rigOf("one", count, 0.1), place: [0, [-1.2, 1], 0] },
      { id: "two", rig: rigOf("two", 0, -0.1) },
    ],
    statements: [{
      type: "meeting", id: "touch", during: spanOf(atMoment("start")), a: side("one"), b: side("two"), law: { type },
    }, {
      type: "goal", id: "arrives", when: { type: "moment", at: atMoment("last") },
      aim: { type: "frame", in: onBody("two", "face"), frame: onBody("one", "face") },
    }],
  });
  const pieces = viewPieces(staging, motion);
  const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
  let bounds = 0;
  let reads = 0;
  let selections = 0;
  // Each law reads the common clearance once. Exclude the reads to prepare the same goal.
  let decisions = 0;
  const observed = { ...staging, staging: { ...staging.staging, get clearance() {
    ++decisions;
    return staging.staging.clearance;
  } } };
  preparePairTable(openContext({ staging: observed, schedule, pieces }), prepared.rules);
  const setup = decisions;
  decisions = 0;
  const prepare = AutoMoviePhysicsClearance.prepare;
  const reader = vi.spyOn(AutoMoviePhysicsClearance, "prepare").mockImplementation((props) => {
    const read = prepare(props);
    return (places, near, selection) => {
      ++reads;
      selections += selection?.length ?? props.pairs.length;
      return read(places, near, selection);
    };
  });
  const impact = vi.spyOn(AutoMoviePhysicsImpact, "resolve");
  const direct = vi.spyOn(AutoMoviePhysicsClearanceReading, "read");
  try {
    const measured = acceptStaged(measureClearances({
      staging: observed, schedule, pieces, prepared, moving: [{ body: 0, interval: motion.interval }], later: [], last: null,
    }, (...args) => {
      const apart = boundApartLinks(...args);
      return (...pair) => {
        ++bounds;
        return apart(...pair);
      };
    }));
    const candidates = decisions - setup;
    assert.deepEqual(direct.mock.calls.map(([props]) => props.pairs.length), [1]);
    const samples = reader.mock.calls.reduce((total, [{ pairs }]) => total + pairs.length, 0);
    const hits = withTimed(staging.staging, (timed) => [...strikesAt(timed).values()].flatMap((at) =>
      acceptStaged(impactsAt(timed, pieces, at)).met));
    assert.equal(hits.length, Number(type === "solid"));
    assert.equal(measured.length, bounds);
    return [candidates, bounds, samples, reads, selections, impact.mock.calls.length];
  } finally {
    direct.mockRestore();
    impact.mockRestore();
    reader.mockRestore();
  }
}

test("a named strike reads only the pair within reach, whether four or eight links pass by", (): void => {
  const reads = [4, 8].flatMap((n) => [true, false].map((named) => {
    const [candidates, bounds, samples, read, selections, impacts] = countStrike(n, named, "solid");
    // One pair is sampled and struck. Only an unnamed strike has to bound the side links first.
    const asked = named ? 1 : n + 1;
    assert.deepEqual([candidates, bounds, samples, impacts], [asked, asked, 1, 1]);
    // Every reading is of that pair alone.
    assert.equal(selections, read);
    assert.deepEqual(countStrike(n, named, "pass"), [0, 0, 0, 0, 0, 0]);
    return read!;
  }));
  // The links that pass by add no reading.
  assert.ok(reads[0]! > 0);
  assert.deepEqual(reads, reads.map(() => reads[0]));
  // The balls around both boxes of 0.1 m certify the way until they meet, from the begin and from half
  // the way. From there on, at 1 m/s, halving stops within a factor of two of the 1 ms that the staging
  // tells apart. Pictures and the end come on top.
  const close = 2 * (Math.sqrt(3) - 1) * 0.1;
  const most = 2 * close / 0.001 + close / AutoMovieGeometryMotionSampling.FRAME_STEP + 4;
  assert.ok(reads[0]! <= most, `${reads[0]} readings, at most ${most}`);
});

test("the meeting index and every pair agree on ordered laws, carried links and changes of scope", (): void => {
  const base = rigOf("carrier", 2, 0.1);
  const rig = { ...base, links: base.links.map((link, i) => i === 0 ? {
    ...link, solids: [...link.solids, { ...link.solids[0]!, id: "extra" }],
  } : link) };
  const interval = spanOf(atMoment("start"));
  const first = spanOf(atMoment("start"), atMoment("switch"));
  const side = { bodies: ["carrier"], only: [{ body: "carrier", part: "extra" }] };
  const other = { bodies: ["target"] };
  const declarations: IAutoMovieStagingMeeting[] = [
    { type: "meeting", id: "all", a: other, b: side, law: { type: "clear", margin: 0.25, yields: "a" }, during: interval },
    { type: "meeting", id: "also", a: side, b: other, law: { type: "solid" }, during: first },
    { type: "meeting", id: "except", a: other, b: { ...side, carried: false }, law: { type: "pass" }, during: first },
  ];
  const bodies = [
    { id: "carrier", rig }, { id: "load", rig: rigOf("load", 0, 0.1) }, { id: "target", rig: rigOf("target", 0, -0.1) },
  ];
  for (const order of [bodies, [...bodies].reverse()]) {
    const { staging, motion, schedule } = playStated({
      bodies: order, end: 1, instants: { switch: 0.5 },
      statements: [meetAt("joins", first, onBody("load", "face"), onBody("carrier", "face")), ...declarations],
    });
    const table = preparePairTable(openContext({ staging, schedule, pieces: viewPieces(staging, motion) }), order.map(() => []));
    assert.equal(table.times.length, 2);
    for (const interval of table.times) {
      const { units, candidates, lawOf } = table.during(interval);
      assert.ok(candidates);
      const partners = candidates();
      const read = (indices: (i: number) => readonly number[]) => units.flatMap((a, i) =>
        indices(i).flatMap((j) => {
          if (j <= i) return [];
          const law = lawOf(a, units[j]!);
          return law === null || typeof law === "string" ? [] : [{ i, j, law }];
        }));
      const expected = read(() => [...units.keys()]);
      assert.deepEqual(read(partners), expected);
      assert.deepEqual(expected.map(({ law }) => law.type), [interval.start === 0 ? "solid" : "clear"]);
    }
  }
});
