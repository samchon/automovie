import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { advanceMotionTransferState } from "./advanceMotionTransferState";

describe("advanceMotionTransferState", () => {
  test("integrates constant jerk: x = v t + a t^2 / 2 + j t^3 / 6", () => {
    assert.deepEqual(advanceMotionTransferState({ value: 0, rate: 1, acceleration: 2 }, 6, 1), {
      value: 3,
      rate: 6,
      acceleration: 8,
    });
  });

  test("returns to the start when run backward for the same seconds", () => {
    const start = { value: 0.3, rate: -1.25, acceleration: 0.5 };
    const back = advanceMotionTransferState(advanceMotionTransferState(start, -0.75, 1.5), -0.75, -1.5);
    assert.ok(Math.abs(back.value - start.value) < 1e-15);
    assert.ok(Math.abs(back.rate - start.rate) < 1e-15);
    assert.ok(Math.abs(back.acceleration - start.acceleration) < 1e-15);
  });

  test("leaves the state unchanged over zero seconds", () => {
    assert.deepEqual(advanceMotionTransferState({ value: 4, rate: 2, acceleration: 1 }, 9, 0), {
      value: 4,
      rate: 2,
      acceleration: 1,
    });
  });
});
