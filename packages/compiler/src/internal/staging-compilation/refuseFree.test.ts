import type { IAutoMovieStaging, IAutoMovieStagingInstant, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";

/** Number of the goal in the list of statements. */
const GOAL = 3;

/** A box that shall be above a cart, which drives or stands. */
const stage = (drives: boolean, met: IAutoMovieStagingInstant): IAutoMovieStaging => {
  const block = (id: string) => createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  const way: IAutoMovieStagingStatement = {
    type: "path", id: "drives", location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
    course: { type: "points", frame: onBody("cart"), in: TRIAL_WORLD, attitude: { type: "free" }, points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: 2 } }] },
  };
  return {
    ...TRIAL_SETTING, id: "meets", end: atMoment("end"),
    bodies: [
      placeBody("cart", block("cart"), {}, true),
      placeBody("box", block("box"), { place: { position: { x: 0, y: 1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 4), met,
      {
        type: "goal", id: "above", location: TRIAL_LOCATION, when: { type: "moment", at: atMoment("met") },
        aim: { type: "frame", in: onBody("cart"), frame: onBody("box"), hold: { y: { type: "held", value: 1 } } },
      },
      ...(drives ? [way] : []),
    ],
  };
};

/** The places at which a staging is refused for something that is not computed. */
const refusals = (staging: IAutoMovieStaging): readonly string[] => {
  const db = createDatabase();
  const run = AutoMovieCompilerStagingCompilation.install({
    records: AutoMovieCompilerRecording.create({ registry: db }),
    rig: () => { throw new Error("Every body states its rig in place."); },
  });
  const compiled = read(db, (context) => run(context, { staging }));
  db.close();
  return compiled.success ? [] : compiled.errors.flatMap(({ kind, segments }) => (kind === "unsupported" ? [segments.join(".")] : []));
};

describe("A contact whose second nobody states", (): void => {
  const bounded = (bounds: NonNullable<IAutoMovieStagingInstant["bounds"]>): IAutoMovieStagingInstant => ({ type: "instant", id: "met", location: TRIAL_LOCATION, bounds });
  const early = bounded([{ after: atMoment("begin"), least: 1 }]);

  test("it is refused with a target that drives and not with one that stands", (): void => {
    assert.deepEqual(refusals(stage(true, early)), [`statements.${GOAL}`]);
    assert.ok(!refusals(stage(false, early)).includes(`statements.${GOAL}`));
  });

  test("a given, a fixed and a wanted time all state the second", (): void => {
    const stated: readonly IAutoMovieStagingInstant[] = [
      momentAt("met", 1),
      bounded([{ after: atMoment("begin"), least: 1, most: 1 }]),
      bounded([{ after: atMoment("begin"), least: 0, prefers: 1 }]),
    ];
    for (const met of stated) assert.ok(!refusals(stage(true, met)).includes(`statements.${GOAL}`), JSON.stringify(met));
  });
});
