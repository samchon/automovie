import { prepareMeasurePhysicalJointLimits as measureLimits } from "../../internal/physical-joint-targets/prepareMeasurePhysicalJointLimits";
import { prepareSolvePhysicalArticulationTargets as solveTargets } from "../../internal/physical-joint-targets/prepareSolvePhysicalArticulationTargets";
import { isPhysicalProfilePairExcluded as excluded } from "../../internal/physical-profile/isPhysicalProfilePairExcluded";

/** Joint limits, articulated poses and profile exclusions. */
export namespace AutoMovieCoreArticulation {
  /** Measure excursions beyond the supplied joint limits. */
  export const prepareMeasurePhysicalJointLimits = measureLimits;

  /** Bind the articulated fit used by the standing pose. */
  export const prepareSolvePhysicalArticulationTargets = solveTargets;

  /** Check the profile's pair exclusions for the two given segments. */
  export const isPhysicalProfilePairExcluded = excluded;
}
