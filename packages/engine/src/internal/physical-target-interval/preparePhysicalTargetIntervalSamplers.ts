import type {
  IAutoMoviePhysicalTargetInterval,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import { preparePhysicalTargetSampler } from "../physical-contact-targets/preparePhysicalTargetSampler";
import type { IPhysicalTargetIntervalSampler } from "./IPhysicalTargetIntervalSampler";
import type { PhysicalTargetIntervalSample } from "./PhysicalTargetIntervalSample";

/** Prepare the selected bones' interpolation over a plan by its clock. */
export function preparePhysicalTargetIntervalSamplers(
  plan: IAutoMoviePhysicalTargetInterval.IPlan,
  duration: number,
  fraction: (t: number) => number,
  selection?: readonly string[],
): PhysicalTargetIntervalSample {
  const speed: number = 1 / duration;
  const samplers: readonly IPhysicalTargetIntervalSampler[] = Object.entries(
    plan.targets,
  )
    .filter(
      ([bone]: [string, IAutoMovieRigidTransform]): boolean =>
        selection === undefined || selection.includes(bone),
    )
    .map(
      ([bone, pose]: [
        string,
        IAutoMovieRigidTransform,
      ]): IPhysicalTargetIntervalSampler => ({
        bone,
        sample: preparePhysicalTargetSampler(plan.from[bone]!, pose, speed),
      }),
    );
  return (
    t: number,
    selected?: readonly string[],
  ): Record<string, IAutoMovieSamplePhysicalTarget.IResult> => {
    const ratio: number = fraction(t);
    return Object.fromEntries(
      (selected === undefined
        ? samplers
        : samplers.filter(({ bone }: IPhysicalTargetIntervalSampler): boolean =>
            selected.includes(bone),
          )
      ).map(
        ({
          bone,
          sample,
        }: IPhysicalTargetIntervalSampler): [
          string,
          IAutoMovieSamplePhysicalTarget.IResult,
        ] => [bone, sample(ratio)],
      ),
    );
  };
}
