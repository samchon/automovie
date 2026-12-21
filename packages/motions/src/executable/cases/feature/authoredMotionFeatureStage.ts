import { authoredFeatureStageBody } from "./authoredFeatureStageBody";
import { authoredFeatureStageEquipment } from "./authoredFeatureStageEquipment";
import { authoredFeatureStageSport } from "./authoredFeatureStageSport";
import type { listMotionFeatureFamilies } from "./listMotionFeatureFamilies";

/**
 * Shared authored staging for the motion feature case suite across all
 * caller-staged families, keeping every family's bare missing-input contract
 * intact when called without staging.
 */
export function authoredMotionFeatureStage(): listMotionFeatureFamilies.IStaging {
  return {
    ...authoredFeatureStageEquipment(),
    ...authoredFeatureStageSport(),
    ...authoredFeatureStageBody(),
  };
}
