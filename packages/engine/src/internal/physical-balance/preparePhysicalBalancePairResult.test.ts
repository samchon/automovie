import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPhysicalBalanceStepPair } from "./IPhysicalBalanceStepPair";
import { preparePhysicalBalancePairResult } from "./preparePhysicalBalancePairResult";

describe("preparePhysicalBalancePairResult", () => {
  const scope = (
    fields: Partial<AutoMovieEnginePhysicalBalance.IAssessment>,
  ): AutoMovieEnginePhysicalBalance.IAssessment =>
    ({
      input: { floor: 0.02 },
      result: { state: "supported", polygon: [], outside: 0.1 },
      spent: 0,
      ...fields,
    }) as unknown as AutoMovieEnginePhysicalBalance.IAssessment;
  const lead = { bone: "left", points: [], position: { x: 0.1, y: 0.05, z: 0.2 } };
  const partner = { bone: "right", points: [], position: { x: -0.1, y: 0.05, z: 0.2 } };
  const planned: IPhysicalBalanceStepPair = {
    travel: { x: 0.3, y: 9, z: -0.1 },
    distance: 0.32,
    seconds: 0.45,
    viable: true,
    violation: 0,
  };

  test("moves both feet by the planned travel onto the floor, with the swing's timing", () => {
    const out = preparePhysicalBalancePairResult(
      scope({ timing: { ramp: 0, acceleration: 1, height: 0.05 } }),
    )(lead, partner, planned);
    assert.equal(out.state, "recovery");
    assert.equal(out.outside, 0.1);
    const step = out.step!;
    assert.equal(step.bone, "left");
    assert.ok(Math.abs(step.target.x - 0.4) < 1e-12);
    assert.equal(step.target.y, 0.02);
    assert.ok(Math.abs(step.target.z - 0.1) < 1e-12);
    assert.equal(step.duration, 0.45);
    assert.equal(step.viable, true);
    assert.equal(step.violation, 0);
    assert.equal(step.pair?.bone, "right");
    assert.ok(Math.abs(step.pair!.target.x - 0.2) < 1e-12);
    assert.equal(step.pair!.target.y, 0.02);
  });

  test("states no timing without the swing's bounds", () => {
    const step = preparePhysicalBalancePairResult(scope({}))(lead, partner, planned).step!;
    assert.equal("duration" in step, false);
    assert.equal("viable" in step, false);
    assert.equal("violation" in step, false);
  });
});
