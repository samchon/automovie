import type { AutoMovieEngineXpbdJoint } from "../AutoMovieEngineXpbdJoint";

export function readXpbdMotorImpulseCap(
  motor: AutoMovieEngineXpbdJoint.IMotor,
  impulse: number,
  h: number,
): number {
  return (
    (impulse < 0
      ? (motor.reverseTorque ?? motor.maximumTorque)
      : motor.maximumTorque) * h
  );
}
