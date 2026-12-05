import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";

/** Scale each torque cap to the impulse over one substep. */
export function prepareXpbdJointMotorCap(
  h: number,
): (motor: AutoMovieEngineXpbdJoint.IMotor, impulse: number) => number {
  return (motor, impulse) =>
    (impulse < 0
      ? (motor.reverseTorque ?? motor.maximumTorque)
      : motor.maximumTorque) * h;
}
