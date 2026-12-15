import {
  IAutoMovieVector3,
  type IAutoMovieFootPlant,
  type IAutoMoviePinStanceTargets,
} from "@automovie/interface";

import type { AutoMovieCoreMotionPlanting } from "../../motion/retarget/AutoMovieCoreMotionPlanting";
import type { IStaticPinLeg } from "./IStaticPinLeg";
import { sampleSteps } from "./sampleSteps";
import { stanceRuns } from "./stanceRuns";
import { stepVelocity } from "./stepVelocity";

/** Prepare static pinning on the clip's sampling clock. */
export function preparePinStaticStanceTargets(
  legs: readonly IStaticPinLeg[],
  times: readonly number[],
): AutoMovieCoreMotionPlanting.PinStance {
  const steps: readonly number[] = sampleSteps(times);
  return (
    resolved: IAutoMoviePinStanceTargets.IProps["resolved"],
    openingTargets?: IAutoMoviePinStanceTargets.IProps["openingTargets"],
  ): IAutoMoviePinStanceTargets.IResult => {
    const plants: IAutoMovieFootPlant[] = [];
    const targets: (IAutoMovieVector3 | undefined)[][] = times.map(
      (): undefined[] => [],
    );

    for (const { foot, index, height } of legs) {
      const heights: (number | null)[] = resolved.map(height);
      for (const run of stanceRuns(heights)) {
        const startFoot: IAutoMovieVector3 =
          resolved[run.start]![index]!.worldPosition;
        const carried: IAutoMovieVector3 | undefined =
          run.start === 0 ? openingTargets?.[index] : undefined;
        const target: IAutoMovieVector3 =
          carried === undefined
            ? {
                x: startFoot.x,
                y: heights[run.start]!,
                z: startFoot.z,
              }
            : { ...carried };
        for (let f: number = run.start; f <= run.end; ++f)
          targets[f]![index] = target;
        // The sample before a run is in swing by construction, so the step into
        // the run's first sample is the foot's approach to the ground.
        const swing: IAutoMovieVector3 | undefined =
          run.start === 0
            ? undefined
            : resolved[run.start - 1]![index]?.worldPosition;
        plants.push({
          foot,
          start: times[run.start]!,
          end: times[run.end]!,
          position: target,
          ...(swing === undefined
            ? {}
            : {
                touchdown: stepVelocity(
                  swing,
                  startFoot,
                  steps[run.start]!,
                ),
              }),
        });
      }
    }

    return { plants, targets };
  };
}
