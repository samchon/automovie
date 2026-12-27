import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { LASTING } from "../test/LASTING";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";
import { beginPose } from "./beginPose";
import { holdPose } from "./holdPose";
import { movePose } from "./movePose";
import { rateOfPose } from "./rateOfPose";
import { readBox } from "./readBox";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

test("the reachable hinge branch beats the nearer mirror without moving either neighbour", (): void => {
  const rig = drawChain("bar", [{ length: 1, freedom: { speed: 100, rest: -60 } }]);
  const stated = stateBodies({
    bodies: [{ rig, fixed: true }, {
      rig: GROUND_RIG, fixed: true,
      place: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
    statements: [wishFrame({
      id: "height", of: { type: "body", body: "bar", frame: "tip" },
      around: { type: "body", body: "ground", frame: "top" }, hold: { y: 0 }, when: LASTING,
    })],
  });
  const at = (angle: number) => ({
    over: 0.1, from: { bodies: [{ ...stated.pose.bodies[0]!, values: Float64Array.of(angle) }] },
  });
  const reach = { ...at(55), other: at(65), jointsOnly: true };
  const props = askPose(stated, { reach });
  const problem = stateProblem(props);
  const start = beginPose(problem);
  assert.equal(start.bodies[0]!.values[0], 55);
  const box = readBox(problem, start);
  assert.equal(box.least[0], 0);
  assert.ok(Math.abs(box.most[0]! - Math.PI / 18) < 1e-15);
  assert.equal(movePose(problem, start, Float64Array.of(1)).bodies[0]!.values[0], 65);
  const solve = AutoMovieKinematicsPoseSolve.solve;
  const angle = acceptStaged(solve(props)).pose.bodies[0]!.values[0]!;
  assert.ok(Math.abs(angle - 60) < 0.1, String(angle));
  assert.equal(acceptStaged(solve(askPose(stated))).pose.bodies[0]!.values[0], -60);
  assert.deepEqual(reach, { ...at(55), other: at(65), jointsOnly: true });
});

test("a unique passage at maximum speed is no stop, and other axes keep their room", (): void => {
  const rig = drawChain("links", [
    { length: 1, freedom: { speed: 100 } },
    { length: 1 },
    { length: 1, freedom: { speed: 1, range: { least: -180, most: 180 } } },
  ]);
  const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
  const zero = { x: 0, y: 0, z: 0 };
  const at = (angle: number): IAutoMovieResolvedPose => ({
    bodies: [{ ...stated.pose.bodies[0]!, values: Float64Array.of(angle, angle, angle),
      velocity: { linear: zero, angular: zero }, rates: Float64Array.of(100, 0, 0) }],
  });
  const reach = { from: at(0), over: 0.1, other: { from: at(20), over: 0.1 }, jointsOnly: true };
  const problem = stateProblem(askPose(stated, { reach, near: at(0), passing: Int32Array.of(0) }));
  const pose = beginPose(problem);
  assert.deepEqual(pose.bodies[0]!.values, Float64Array.of(10, 0, 0));
  const state = readState(problem, pose);
  const hold = holdPose(problem, state);
  for (const rests of [true, false]) {
    const answer = rateOfPose(problem, state, hold, rests);
    assert.ok(Math.abs(answer.pose.bodies[0]!.rates![0]! - 100) < 1e-10);
    assert.deepEqual(answer.freeRates, Int32Array.of(0, 1, 2));
  }
});
