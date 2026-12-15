import type { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";

/** Scale each torque cap to the impulse over one substep. */
export function prepareXpbdJointMotorCap(
  h: number,
): (motor: AutoMovieCoreXpbdJoint.IMotor, impulse: number) => number {
  return (motor, impulse) =>
    (impulse < 0
      ? (motor.reverseTorque ?? motor.maximumTorque)
      : motor.maximumTorque) * h;
}
