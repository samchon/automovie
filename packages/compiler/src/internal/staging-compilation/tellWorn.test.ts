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
        (dressing, body) => dressing.id === "sleeve" && body.id === "figure",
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
