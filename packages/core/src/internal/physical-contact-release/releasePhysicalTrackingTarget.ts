import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

/** Withdraw authored tracking and keep the declared protective joint strengths. */
export function releasePhysicalTrackingTarget(
  target: IAutoMoviePhysicalSimulationInput.ITarget,
): IAutoMoviePhysicalSimulationInput.ITarget {
  return {
    ...target,
    dynamicSegments: undefined,
    strength: 0,
    jointStrength: target.releasedJointStrength ?? target.jointStrength,
  };
}
