import type { IAutoMovieStaging, IAutoMovieStagingCycle } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { playSteps } from "../leg-solving/playSteps";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { waysAt } from "./waysAt";

/** One bend and return of a hinge for each metre of a 4 m way in 4 s. */
function drive(byDistance: boolean) {
  const cycle: IAutoMovieStagingCycle = {
    type: "cycle", id: "steps", from: atMoment("begin"),
    period: byDistance
      ? { least: 0.5, prefers: { type: "way", frame: onBody("cart"), in: TRIAL_WORLD, metres: 1 } }
      : { least: 1, most: 1 },
    until: { type: "passes", count: 4 },
    members: [0, 0.5].map((phase) => ({
      phase,
      statements: [
        { type: "instant", id: phase === 0 ? "down" : "up" },
        goalOnValue({
          id: phase === 0 ? "straight" : "bent", at: atMoment(phase === 0 ? "down" : "up"),
          body: "leg", of: "h0", axis: "turn", value: phase === 0 ? 0 : 30, spread: 0,
        }),
      ],
    })),
  };
  const initial: IAutoMovieStaging = createDrive([cycle]);
  return withTimed({
    ...initial,
    bodies: [initial.bodies[0]!, placeBody("leg", createReachRig("leg", ["x"], 0.4, 0), {}, true)],
    statements: initial.statements.map((one) => one.type === "path" && one.course.type === "points" ? {
      ...one, pace: { type: "keyed" },
      course: {
        ...one.course,
        points: one.course.points.map((point, i) => ({
          ...point, at: atMoment(i === 0 ? "begin" : "end"), velocity: { x: 0, y: 0, z: 1 },
        })),
      },
    } : one),
  }, (timed) => {
    for (const second of [0.5, 1, 2, 3, 3.5]) {
      const cart = waysAt(timed.ways, second, "left")[0]!;
      assert.equal(cart.velocity.linear.z, 1);
      assert.equal(cart.at.position.z, second);
    }
    let poses: number = 0;
    let approaches: number = 0;
    const played = playSteps({
      ...timed, passes: {
        ...timed.passes,
        solvePose: (unit, props) => {
          ++poses;
          return timed.passes.solvePose(unit, props);
        },
        layApproach: (unit, props) => {
          ++approaches;
          return timed.passes.layApproach(unit, props);
        },
      },
    }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
    assert.equal(played.type, "played");
    const begins = timed.staging.statements.flatMap(({ statement, from }) =>
      statement.type === "instant" && statement.id === "down" ? [timed.schedule.seconds[from]!] : []);
    return { begins, poses, approaches, corrections: played.movement.corrections.length, pieces: played.movement.pieces };
  });
}

test("at one metre a second the distance clock keeps the bends of the common clock", (): void => {
  const common = drive(false);
  const distance = drive(true);
  assert.deepEqual(common.begins, [0, 1, 2, 3]);
  assert.ok(common.approaches > 0);
  assert.deepEqual(distance, common);
});
