import type { IAutoMovieConstraintError, IAutoMovieMotionCourseFlight } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareFlight } from "./prepareFlight";

test("unreachable speed retains only the completed flight prefix and never reads later legs", () => {
  const course: IAutoMovieMotionCourseFlight = {
    type: "flight", acceleration: 2, deceleration: 2,
    start: { time: 0, position: { x: 0, y: 2, z: 0 }, heading: 0, climb: 0, speed: 4 },
    legs: [
      { type: "climb", angle: 0, length: 8, speed: 4 },
      { type: "climb", angle: 0, length: 1, speed: 100 },
      { type: "climb", angle: 0, get length(): number { throw new Error("unreachable leg"); }, speed: 4 },
    ],
  };
  assert.equal(prepareFlight(course), null);
  const issues: IAutoMovieConstraintError[] = [];
  const plan = prepareFlight(course, (issue) => issues.push(issue));
  assert.ok(plan);
  assert.equal(issues.length, 1);
  assert.equal(issues[0]!.path, "$input.course.legs[1].speed");
  assert.equal(issues[0]!.location?.filmTime, 2);
  assert.deepEqual(issues[0]!.location?.point, { x: 0, y: 2, z: 8 });
  assert.equal(plan.legs.length, 1);
  assert.equal(plan.phases.length, 1);
  assert.deepEqual(plan.instants, [{ label: "leg1Start", time: 0 }]);
  assert.equal(prepareFlight.frame(plan.phases, 9).transform.position.z, 8);
});
