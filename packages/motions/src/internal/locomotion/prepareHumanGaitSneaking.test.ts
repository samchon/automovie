import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanGaitSneaking } from "./prepareHumanGaitSneaking";

describe("prepareHumanGaitSneaking", () => {
  test("shortens the walking step to four fifths at the sneak's Froude number", () => {
    const gait = prepareHumanGaitSneaking({});
    assert.equal(gait.froude, 0.04);
    // The walking step 1.2 Fr^(1/4) at 0.04 is 1.2 sqrt(0.2); four fifths of it 0.96 sqrt(0.2).
    assert.ok(Math.abs(gait.step(0.04) - 0.96 * Math.sqrt(0.2)) <= 1e-12);
    assert.deepStrictEqual(gait.arms, { shoulder: 2, elbow: 30, swing: 0 });
  });

  test("lets the variant replace any field it names", () => {
    const step = (froude: number): number => froude;
    const gait = prepareHumanGaitSneaking({ step, swing: 0.5 });
    assert.equal(gait.step, step);
    assert.equal(gait.swing, 0.5);
    assert.equal(gait.froude, 0.04);
  });
});
