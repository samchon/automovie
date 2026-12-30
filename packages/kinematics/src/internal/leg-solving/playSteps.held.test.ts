import type { IAutoMovieDirections } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { acceptStaged } from "../test/acceptStaged";
import { playInLegs } from "../test/playInLegs";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { playSteps } from "./playSteps";

const OPEN = { type: "open" } as const;
const FREE: IAutoMovieDirections = { x: OPEN, y: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN };

test.each(["x", "y"] as const)("opposing pivots hold their orientations and reverse after release about %s", (axis) => {
  const ends = [{ body: "one", sign: 1 }, { body: "other", sign: -1 }];
  const held = (value: number) => ({ type: "held" as const, value });
  const { timed, played } = playInLegs({
    ...TRIAL_SETTING, id: "opposite", end: atMoment("end"),
    bodies: ends.map(({ body }) => placeBody(body, createReachRig(body, [axis], 0.4, 0), {}, true)),
    statements: [
      momentAt("begin", 0), momentAt("take", 1), momentAt("release", 1.5), momentAt("end", 3),
      ...ends.flatMap(({ body, sign }) => [
        {
          type: "relation" as const, id: "hold-" + body, meet: "frames" as const,
          during: spanOf(atMoment("take"), atMoment("release")), a: TRIAL_WORLD, b: onBody(body, "tip"),
          hold: {
            x: OPEN, y: OPEN, z: OPEN, turnX: held(axis === "x" ? sign * 60 : 0),
            turnY: held(axis === "y" ? sign * 60 : 0), turnZ: held(0),
          },
          begin: { over: 0, clear: 0, approach: { from: atMoment("begin") } },
        },
        {
          ...goalOnValue({ id: "back-" + body, at: atMoment("end"), body, of: "h0", axis: "turn", value: -sign * 30, spread: 0 }),
          approach: { from: atMoment("release") },
        },
      ]),
    ],
  });
  assert.deepEqual(played.checked.violations, []);
  const read = (second: number, side: "left" | "right") => acceptStaged(readPose({
    passes: timed.passes, staging: timed.staging, pieces: played.movement.pieces, bodies: [0, 1], second, side,
  })).bodies;
  for (const second of [1, 1.25, 1.5])
    for (const side of ["left", "right"] as const)
      for (const { body, values, rates } of read(second, side)) {
        near(values[0]!, ends[body]!.sign * 60, TRIAL_SETTING.tolerance.angle, "the held orientation");
        near(rates![0]!, 0, 1e-9, "the pivot stands on both sides of the join");
      }
  for (const { body, values } of read(3, "left"))
    near(values[0]!, -ends[body]!.sign * 30, TRIAL_SETTING.tolerance.angle, "the opposing target after release");
});

test.each(["x", "y"] as const)("a hold goes on from the posture that an earlier step has solved, on hinges about %s", (axis): void => {
  // Both hinges leave the tip in the plane that the hold asks for, so only the posture before tells where it stays.
  const turns: IAutoMovieDirections = { ...FREE, [axis === "x" ? "turnX" : "turnY"]: { type: "held", value: 0 } };
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "stays", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", [axis, axis], 0.5, 0), {}, true), placeBody("flag", createReachRig("flag", [axis], 0.5, 0), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("take", 1), momentAt("middle", 1.5), momentAt("release", 2), momentAt("late", 2.5), momentAt("end", 3),
      { type: "relation", id: "stays", during: spanOf(atMoment("take"), atMoment("release")), a: TRIAL_WORLD, b: onBody("arm", "tip"), meet: "frames", hold: { ...FREE, [axis]: { type: "held", value: 0 } } },
      goalOnValue({ id: "bends", at: atMoment("take"), body: "arm", of: "h0", axis: "turn", value: -45, spread: 0 }),
      // The flag follows the arm up to the middle of the hold and leads it later, so the arm is played in two steps.
      { type: "relation", id: "follows", during: spanOf(atMoment("begin"), atMoment("middle")), a: onBody("arm", "tip"), b: onBody("flag", "tip"), meet: "frames", hold: turns, lead: 1 },
      { type: "relation", id: "leads", during: spanOf(atMoment("late"), atMoment("end")), a: onBody("flag", "tip"), b: onBody("arm", "tip"), meet: "frames", hold: turns, lead: 1 },
    ],
  });
  assert.ok(timed.steps.filter(({ stretches }) => stretches.some(({ body }) => body === 0)).length > 1, "the arm is played in steps");
  const played = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.ok(played.type === "played");
  assert.deepEqual(played.checked.violations, []);
  for (const second of [1.5, 1.75, 2]) {
    const { bodies } = acceptStaged(readPose({ passes: timed.passes, staging: timed.staging, pieces: played.movement.pieces, bodies: [0], second, side: "left" }));
    near(bodies[0]!.values[0]!, -45, TRIAL_SETTING.tolerance.angle, `the first hinge at ${second}`);
  }
});
