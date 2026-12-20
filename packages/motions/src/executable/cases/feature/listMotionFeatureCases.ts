import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { type IMotionFeatureStaging, listMotionFeatureFamilies } from "./listMotionFeatureFamilies";

/**
 * Every feature case registered by {@link listMotionFeatureFamilies}.
 *
 * @returns The cases, in report order. A family that failed to state its cases
 *   adds none; {@link listMotionFeatureFamilies} reports it.
 */
export async function listMotionFeatureCases(stage?: IMotionFeatureStaging): Promise<readonly IMotionFeatureCase[]> {
  return (await listMotionFeatureFamilies(stage)).flatMap(({ cases }) => cases);
}
