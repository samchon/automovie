import { assert, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { prepareXpbdJointMotorCap } from "./prepareXpbdJointMotorCap";

it("picks the torque cap by impulse direction even when the demand points the other way", () => {
  const cap: ReturnType<typeof prepareXpbdJointMotorCap> =
    prepareXpbdJointMotorCap(0.25);
  const motor: AutoMovieEngineXpbdJoint.IMotor = {
    speed: -100,
    damping: 1,
    maximumTorque: 8,
    reverseTorque: 2,
  };

  assert.equal(cap(motor, 1), 2);
  assert.equal(cap(motor, -1), 0.5);
  assert.equal(cap(motor, 0), 2);
  assert.equal(cap({ ...motor, reverseTorque: undefined }, -1), 2);
});
