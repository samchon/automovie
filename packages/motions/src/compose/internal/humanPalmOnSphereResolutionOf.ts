import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";

/*
 * The turn, degrees, that moves a contact on a sphere the model's
 * millimetre.
 * Parameter radius: The sphere's radius, metres.
 * Returns: The resolution, degrees.
 */
export function humanPalmOnSphereResolutionOf(radius: number): number {
  return (HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000 / radius) * (180 / Math.PI);
}
