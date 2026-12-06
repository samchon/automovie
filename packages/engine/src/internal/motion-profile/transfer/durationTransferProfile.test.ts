import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionProfile as Profile } from "../../../motion/AutoMovieEngineMotionProfile";
import { durationTransferProfile } from "./durationTransferProfile";

const rest: Profile.ITransferJoint = {
  from: { value: 0, rate: 0, acceleration: 0 },
  to: { value: 10, rate: 0, acceleration: 0 },
  rate: 2,
  acceleration: 1,
  jerk: 1,
};

describe("durationTransferProfile", () => {
  test("stretches a rest-to-rest move to a longer duration, arriving exactly then within the caps", () => {
    const solution = durationTransferProfile(rest, 12);
    assert.ok(solution);
    assert.equal(solution.end, 12);
    const late = solution.at(12 * (1 - 1e-12));
    assert.ok(Math.abs(late.value - 10) < 1e-8);
    let previous: number = 0;
    for (let k = 1; k <= 96; ++k) {
      const state = solution.at((12 * k) / 96);
      assert.ok(state.rate >= -1e-9 && state.rate <= 2 + 1e-9);
      assert.ok(Math.abs(state.acceleration) <= 1 + 1e-9);
      assert.ok(state.value >= previous - 1e-12);
      previous = state.value;
    }
  });

  test("refuses a duration shorter than the time-optimal 8 s", () => {
    assert.equal(durationTransferProfile(rest, 7), undefined);
  });
});
