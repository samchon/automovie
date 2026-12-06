import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { gait } from "./gait";

describe("gait", () => {
  test("swings a step for twice the share of the stride each foot is off the ground", () => {
    // A foot down for 0.3 of the stride is airborne for 0.7 of it, which is
    // 1.4 step periods; a duty of one half leaves one whole step period.
    assert.ok(Math.abs(gait(1.3, 0.3, 0.1, 30, 5).swing - 1.4) <= 1e-15);
    assert.equal(gait(1.3, 0.5, 0.1, 30, 5).swing, 1);
  });

  test("takes no time per step when standing still", () => {
    assert.equal(gait(1.3, 0.3, 0.1, 30, 5).step(0), 0);
  });
});
