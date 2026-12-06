import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";
import { buildTransferSolution } from "./buildTransferSolution";

const rest: Profile.ITransferJoint = {
  from: { value: 0, rate: 0, acceleration: 0 },
  to: { value: 10, rate: 0, acceleration: 0 },
  rate: 2,
  acceleration: 1,
  jerk: 1,
};
// The double-S of D 10, v 2, a 1, j 1: unit jerk ramps around 1 s plateaus and a 2 s cruise.
const times: number[] = [1, 1, 1, 2, 1, 1, 1];

describe("buildTransferSolution", () => {
  test("certifies the hand double-S and reads its cruise and ends", () => {
    const solution = buildTransferSolution(rest, times, "UDDU", "ACC0_ACC1_VEL", 1, 2, -2, 1, -1);
    assert.ok(solution);
    assert.equal(solution.end, 8);
    assert.equal(solution.minimum, 0);
    assert.equal(solution.maximum, 10);
    assert.equal(solution.direction, 1);
    // 3 m after the acceleration phase, then 2 m/s for a second.
    const cruise = solution.at(4);
    assert.ok(Math.abs(cruise.value - 5) < 1e-12);
    assert.ok(Math.abs(cruise.rate - 2) < 1e-12);
    assert.deepEqual(solution.at(8), rest.to);
    assert.deepEqual(solution.at(0), rest.from);
  });

  test("finds an interior extremum where the rate crosses zero inside a section", () => {
    // From 1 m/s under -1 m/s^2 for 2 s: x peaks at 1/2 after 1 s, back at 0 with -1 m/s.
    const joint: Profile.ITransferJoint = {
      from: { value: 0, rate: 1, acceleration: -1 },
      to: { value: 0, rate: -1, acceleration: -1 },
      rate: 2,
      acceleration: 1,
      jerk: 1,
    };
    const solution = buildTransferSolution(joint, [0, 2, 0, 0, 0, 0, 0], "UDDU", "NONE", 1, 2, -2, 1, -1);
    assert.ok(solution);
    assert.ok(Math.abs(solution.maximum - 0.5) < 1e-15);
    assert.equal(solution.minimum, 0);
  });

  test("refuses a negative or imaginary section, an empty declared plateau and a jerk above the cap", () => {
    assert.equal(buildTransferSolution(rest, [1, 1, 1, 2, 1, 1, -1], "UDDU", "ACC0_ACC1_VEL", 1, 2, -2, 1, -1), undefined);
    assert.equal(buildTransferSolution(rest, [1, 1, 1, NaN, 1, 1, 1], "UDDU", "ACC0_ACC1_VEL", 1, 2, -2, 1, -1), undefined);
    assert.equal(buildTransferSolution(rest, [1, 1, 1, 0, 1, 1, 1], "UDDU", "VEL", 1, 2, -2, 1, -1), undefined);
    assert.equal(buildTransferSolution(rest, times, "UDDU", "ACC0_ACC1_VEL", 1.5, 2, -2, 1, -1), undefined);
  });

  test("refuses a rate beyond the cap, a missed target and a mismatched duration", () => {
    assert.equal(buildTransferSolution(rest, times, "UDDU", "ACC0_ACC1_VEL", 1, 1.5, -1.5, 1, -1), undefined);
    assert.equal(
      buildTransferSolution({ ...rest, to: { ...rest.to, value: 11 } }, times, "UDDU", "ACC0_ACC1_VEL", 1, 2, -2, 1, -1),
      undefined,
    );
    assert.equal(buildTransferSolution(rest, times, "UDDU", "ACC0_ACC1_VEL", 1, 2, -2, 1, -1, 9), undefined);
    assert.equal(buildTransferSolution(rest, times, "UDDU", "ACC0_ACC1_VEL", 1, 2, -2, 1, -1, 8)?.end, 8);
  });
});
