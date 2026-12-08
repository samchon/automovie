import type {
  IAutoMovieSolvePhysicalArticulationTargets,
} from "@automovie/interface";

import {
  prepareSolvePhysicalTargetForest,
} from "../physical-contact-tracking/prepareSolvePhysicalTargetForest";

export function prepareSolvePhysicalArticulationTargets(
  fixed: Pick<IAutoMovieSolvePhysicalArticulationTargets.IInput, "profile" | "bones">,
): (
  moment: Omit<
    IAutoMovieSolvePhysicalArticulationTargets.IInput,
    "profile" | "bones"
  >,
) => IAutoMovieSolvePhysicalArticulationTargets.IResult {
  const solve: ReturnType<typeof prepareSolvePhysicalTargetForest> =
    prepareSolvePhysicalTargetForest({
      bones: fixed.bones,
      segments: fixed.profile.segments,
      joints: fixed.profile.joints,
    });
  return (
    moment: Omit<
      IAutoMovieSolvePhysicalArticulationTargets.IInput,
      "profile" | "bones"
    >,
  ): IAutoMovieSolvePhysicalArticulationTargets.IResult => {
    const { targets, residual } = solve({
      iterations: moment.iterations,
      tolerance: moment.tolerance,
      measure: moment.measure,
      linearize: moment.linearize,
      targets: moment.targets,
    });
    return { targets, residual };
  };
}
