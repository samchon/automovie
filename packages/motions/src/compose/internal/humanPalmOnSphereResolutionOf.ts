import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";

/*
 * The turn, degrees, that moves a contact on a sphere the model's
 * millimetre.
 * Parameter radius: The sphere's radius, metres.
 * Returns: The resolution, degrees.
 */
export function humanPalmOnSphereResolutionOf(radius: number): number {
  return (HumanArmTrajectoryTerms.TOLERANCE / 1000 / radius) * (180 / Math.PI);
}
