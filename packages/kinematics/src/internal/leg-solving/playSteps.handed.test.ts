import type { IAutoMovieDirections } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import { playSteps } from "./playSteps";

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };

test.each([
  ["that weighs nothing", 0],
  ["that weighs", TRIAL_SETTING.gravity.y],
] as const)("a thing %s stays where it was brought while a second holder takes it", (_name, weight): void => {
  const half = { x: 0.03, y: 0.03, z: 0.03 };
  const [lies, brought] = [{ x: 0.15, y: 0.2, z: 0.6 }, { x: 0.1, y: 0.4, z: 0.6 }];
  const site = (id: string, y: number) => ({ id, frame: { ...TRIAL_ORIGIN, position: { x: 0, y, z: 0 } } });
  const timed = timeStaging({
    ...TRIAL_SETTING, gravity: { x: 0, y: weight, z: 0 }, id: "handed", end: atMoment("end"),
    bodies: [
      placeBody("giver", createReachRig("giver", ["y", "x", "x"], 0.3, -40), {}, true),
      placeBody("taker", createReachRig("taker", ["y", "x", "x"], 0.3, -40), { place: { position: { x: 0, y: 0, z: 1.2 }, rotation: turnBy("y", 180) } }, true),
      placeBody("thing", createBlockRig({ id: "thing", half, mass: 0.1, sites: [site("top", 0.03), site("bottom", -0.03)] }), { place: { ...TRIAL_ORIGIN, position: lies } }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("take", 0.8), momentAt("lift", 0.9), momentAt("brought", 1.6), momentAt("handed", 2.4), momentAt("leave", 2.5), momentAt("end", 3),
      meetAt("lies", spanOf(atMoment("begin"), atMoment("lift")), offsetFrom(TRIAL_WORLD, { ...lies, y: 0.17 }, turnBy("x", 180)), onBody("thing", "bottom")),
      meetAt("gives", spanOf(atMoment("take"), atMoment("leave")), onBody("giver", "tip"), onBody("thing", "top"), { hold: OPEN }),
      goalOnPlace("brings", atMoment("brought"), onBody("thing"), brought),
      meetAt("takes", spanOf(atMoment("handed"), atMoment("end")), onBody("taker", "tip"), onBody("thing", "bottom"), { hold: OPEN }),
    ],
  });
  const played = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.ok(played.type === "played");
  const facts: string = JSON.stringify({
    steps: timed.steps.map(({ stretches }) => stretches),
    places: [0.9, 1.6, 2, 2.4, 2.45, 2.5, 3].map((second) => [second, acceptStaged(readPose({
      passes: timed.passes, staging: timed.staging, pieces: played.movement.pieces, bodies: [2], second, side: "left",
    })).bodies[0]!.root.position]),
  });
  for (const second of [1.6, 2, 2.4, 2.45, 2.5, 3]) {
    const { position } = acceptStaged(readPose({
      passes: timed.passes, staging: timed.staging, pieces: played.movement.pieces, bodies: [2], second, side: "left",
    })).bodies[0]!.root;
    for (const axis of ["x", "y", "z"] as const)
      near(position[axis], brought[axis], 2 * TRIAL_SETTING.tolerance.distance, `${axis} at ${second}, ${facts}`);
  }
});
