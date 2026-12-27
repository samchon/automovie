import type { IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { prepareDeparture } from "./prepareDeparture";
import { tellWorn } from "./tellWorn";

const FIGURE: IAutoMovieRig = createBlockRig({ id: "figure", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
const SLEEVE: IAutoMovieRig = {
  ...createBlockRig({ id: "sleeve", half: { x: 0.01, y: 0.01, z: 0.01 }, mass: 1, sites: [] }),
  loose: [{
    type: "cord", id: "cloth", material: "surface", closed: false, radius: 0.01, density: 0.2, stretch: null, bend: 0, twist: 0,
    rest: Float64Array.of(0, 0, 0, 0, -0.5, 0, 0, -1, 0), fixed: [],
  }],
};
const named = (body: IAutoMovieStagingBody, target: "human" | "dressing"): IAutoMovieStagingBody => ({
  ...body, rig: { type: "reference", target, id: body.id },
});
const goes: IAutoMovieStagingStatement = {
  type: "path", id: "goes", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
  course: { type: "points", frame: onBody("figure"), in: TRIAL_WORLD, points: [{ place: { x: 1, y: 0, z: 0 } }], attitude: { type: "free" } },
};
const holds: IAutoMovieStagingStatement = {
  type: "relation", id: "holds", during: spanOf(atMoment("begin")), meet: "frames", a: onBody("figure"), b: onBody("sleeve"),
};

/** The places at which a dressing that keeps its shape is told. */
function told(
  statements: readonly IAutoMovieStagingStatement[],
  more: Partial<IAutoMovieStagingBody> = {},
): readonly unknown[] {
  const db = createDatabase();
  const run = AutoMovieCompilerStagingCompilation.install({
    records: AutoMovieCompilerRecording.create({ registry: db }),
    rig: (_, { id }) => ({ success: true, value: id === "figure" ? FIGURE : SLEEVE }),
    inspect: (_, played) =>
      tellWorn(
        played.bodies,
        {
          compilation: { motion: played.motion, report: undefined as never },
          timed: played.timed,
        },
        { wearer: ({ id }) => id === "sleeve" ? "figure" : null, figure: ({ id }) => id },
      ),
  });
  const drawn = read(db, (context) => run(context, { staging: {
    ...TRIAL_SETTING, id: "dressed", end: atMoment("end"),
    bodies: [
      named(placeBody("figure", FIGURE, { place: TRIAL_ORIGIN }, true), "human"),
      { ...named(placeBody("sleeve", SLEEVE, {}, true), "dressing"), ...more },
    ],
    statements: [momentAt("begin", 0), momentAt("end", 1), ...statements],
  } }));
  db.close();
  assert.ok(drawn.value !== null);
  return (drawn.warnings ?? []).flatMap(({ kind, segments, reason }) =>
    (kind === "uncalculated" && reason.includes("who wears it") ? [segments] : []));
}

test("a dressing that stands as its own body is told while its wearer moves out of it", (): void => {
  assert.deepEqual(told([goes]), [["bodies", 1, "simulates"]]);
});

test("a wearer that stands still, a dressing that its wearer carries whole and a simulated one are not told", (): void => {
  assert.deepEqual(told([]), []);
  assert.deepEqual(told([goes, holds], { fixed: false }), []);
  assert.deepEqual(told([goes], { simulates: ["cloth"] }), []);
});

test("one moving branch reaches a cycle of holders and each shared branch is read once", () => {
  const free = { type: "free", place: 0, attitude: 0, interval: { start: 0, end: 1 } } as const;
  const held = (body: number) => ({ ...free, type: "held" as const, body, link: 0, relation: 0 });
  let reads = 0;
  const chain = Array.from({ length: 64 }, (_, body) => ({
    coordinates: new Int32Array(),
    get placements() {
      ++reads;
      return [held(body + 1), held(body + 1)];
    },
  }));
  for (const place of [0, 1]) {
    reads = 0;
    const leaves = prepareDeparture({
      curves: [0, 1].map((rate) => ({
        kind: "scalar", width: 1, times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(0, rate, 0, 0),
      })),
      bodies: [
        ...chain,
        { coordinates: new Int32Array(), placements: [held(0), { ...free, place }] },
        { coordinates: new Int32Array(), placements: [free] },
        { coordinates: new Int32Array(), placements: [held(0)] },
      ],
    });
    assert.equal(leaves(0, 65), place === 1);
    for (let i = 1; i <= 64; ++i) assert.equal(leaves(i, 65), place === 1);
    assert.equal(leaves(0, 66), false);
    assert.equal(reads, 64);
  }
});
