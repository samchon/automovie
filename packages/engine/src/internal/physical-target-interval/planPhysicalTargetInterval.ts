import type {
  IAutoMoviePhysicalTargetInterval,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import type { PhysicalTargetIntervalSample } from "./PhysicalTargetIntervalSample";
import { preparePhysicalTargetIntervalSample } from "./preparePhysicalTargetIntervalSample";

/**
 * Plan a target interval, retaining the completed prefix when an in-interval
 * revision changes its future goal.
 */
export function planPhysicalTargetInterval(
  input: IAutoMoviePhysicalTargetInterval.IPlanInput,
  samplePrevious?: PhysicalTargetIntervalSample,
): IAutoMoviePhysicalTargetInterval.IPlan {
  const start: number =
    input.previous?.step === input.step
      ? (Math.round(input.time * input.nativeRate) - 1) / input.nativeRate
      : (input.step - 1) / input.rate;
  return {
    step: input.step,
    revision: input.revision,
    start,
    from:
      input.previous?.step === input.step
        ? Object.fromEntries(
            Object.entries(
              (
                samplePrevious ??
                preparePhysicalTargetIntervalSample(input.previous, input.rate)
              )(start),
            ).map(
              ([bone, goal]: [
                string,
                IAutoMovieSamplePhysicalTarget.IResult,
              ]): [string, IAutoMovieRigidTransform] => [bone, goal.pose],
            ),
          )
        : input.previous?.step === input.step - 1
          ? input.previous.targets
          : input.initial,
    targets: input.targets,
  };
}
