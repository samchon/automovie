import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanForceBreakingTime } from "./readHumanForceBreakingTime";
import { solveHumanForceBreakingLoad } from "./solveHumanForceBreakingLoad";

test("keeps the required load finite for a span below floating-point spacing", () => {
  const duration = 1e-18;
  const load = solveHumanForceBreakingLoad({
    mass: 1,
    frequency: 1,
    edge: 1,
    duration,
  });

  assert.ok(Number.isFinite(load));
  assert.ok(Math.abs(load * duration - 1) <= 2 * Number.EPSILON);
});

test("retains a positive crossing time when the load dominates the base", () => {
  const time = readHumanForceBreakingTime({
    mass: 1,
    frequency: 1,
    edge: 1,
    force: 1e18,
  });

  assert.ok(time > 0);
  assert.ok(Math.abs(time * 1e18 - 1) <= 2 * Number.EPSILON);
});
