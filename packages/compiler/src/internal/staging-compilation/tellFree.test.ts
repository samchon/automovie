import type { IAutoMovieStaging, IAutoMovieStagingInstant, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createExcavatorRig } from "../test/trial/createExcavatorRig";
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

/** A box that shall be above a cart at a moment. The cart drives or stands. */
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

/** The places of what is drawn without its calculation. The motion is there in every case. */
const uncalculated = (staging: IAutoMovieStaging): readonly string[] => {
  const db = createDatabase();
  const run = AutoMovieCompilerStagingCompilation.install({
    records: AutoMovieCompilerRecording.create({ registry: db }),
    rig: () => { throw new Error("Every body states its rig in place."); },
  });
  const compiled = read(db, (context) => run(context, { staging }));
  db.close();
  assert.ok(compiled.value !== null, compiled.success ? "" : JSON.stringify(compiled.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return compiled.success ? [] : compiled.errors.flatMap(({ kind, segments }) => (kind === "uncalculated" ? [segments.join(".")] : []));
};

/** The box shall come near the cart, wherever it does. It is free, or it stands. */
const apart = (drives: boolean, met: IAutoMovieStagingInstant, stands: boolean = false): IAutoMovieStaging => {
  const own: IAutoMovieStaging = stage(drives, met);
  return {
    ...own,
    bodies: own.bodies.map((body) => (body.id === "box" ? { ...body, fixed: stands } : body)),
    statements: own.statements.map((statement) =>
      statement.type === "goal"
        ? { ...statement, aim: { type: "measure", measure: { type: "distance", from: onBody("cart"), to: onBody("box") }, within: { most: 1 } } }
        : statement,
    ),
  };
};

describe("A contact whose second nobody states", (): void => {
  const bounded = (bounds: NonNullable<IAutoMovieStagingInstant["bounds"]>): IAutoMovieStagingInstant => ({ type: "instant", id: "met", location: TRIAL_LOCATION, bounds });
  const early = bounded([{ after: atMoment("begin"), least: 1 }]);

  test("a frame that comes to one that drives finds its second, so nothing is told", (): void => {
    assert.deepEqual(uncalculated(stage(true, early)), []);
    assert.deepEqual(uncalculated(stage(false, early)), []);
  });

  test("a given, a fixed and a wanted time all state the second", (): void => {
    const stated: readonly IAutoMovieStagingInstant[] = [
      momentAt("met", 1),
      bounded([{ after: atMoment("begin"), least: 1, most: 1 }]),
      bounded([{ after: atMoment("begin"), least: 0, prefers: 1 }]),
    ];
    assert.deepEqual(uncalculated(apart(true, early)), [`statements.${GOAL}`]);
    for (const met of stated) assert.ok(!uncalculated(apart(true, met)).includes(`statements.${GOAL}`), JSON.stringify(met));
  });

  test("a target that a goal moves is no target that stands", (): void => {
    const still: IAutoMovieStaging = apart(false, early);
    const shoved: IAutoMovieStagingStatement = {
      type: "goal", id: "shoved", location: TRIAL_LOCATION, when: { type: "moment", at: atMoment("end") },
      aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("cart"), hold: { z: { type: "held", value: 2 } } },
    };
    assert.deepEqual(uncalculated(still), []);
    assert.deepEqual(uncalculated({ ...still, statements: [...still.statements, shoved] }), [`statements.${GOAL}`]);
  });

  test("a distance between two things that move is told, and one to a thing that stands is not", (): void => {
    assert.deepEqual(uncalculated(apart(true, early)), [`statements.${GOAL}`]);
    assert.ok(!uncalculated(apart(true, early, true)).includes(`statements.${GOAL}`));
  });

  test("a target on the same body is told when a joint moves it and not on its root", (): void => {
    const own = (target: string, frame: string): IAutoMovieStaging => ({
      ...TRIAL_SETTING, id: "own", end: atMoment("end"),
      bodies: [placeBody("machine", createExcavatorRig(1), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("end", 4), early,
        {
          type: "goal", id: "own", location: TRIAL_LOCATION, when: { type: "moment", at: atMoment("met") },
          aim: {
            type: "frame", in: onBody("machine", target), frame: onBody("machine", frame),
            hold: { x: { type: "open" }, y: { type: "held", value: 2 }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          },
        },
      ],
    });
    assert.deepEqual(uncalculated(own("hook", "tracks")), [`statements.${GOAL}`]);
    assert.ok(!uncalculated(own("tracks", "hook")).includes(`statements.${GOAL}`));
  });
});
