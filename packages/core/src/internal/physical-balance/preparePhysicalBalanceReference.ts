import type {
  IAutoMoviePhysicalBalanceReference,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalTargetInterval,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalTargetInterval } from "../../physics/constraint/AutoMovieCorePhysicalTargetInterval";
import { preparePhysicalTargetSampler } from "../physical-contact-targets/preparePhysicalTargetSampler";
import { preparePhysicalTargetIntervalSample } from "../physical-target-interval/preparePhysicalTargetIntervalSample";

export function preparePhysicalBalanceReference(
  fixed: Pick<IAutoMoviePhysicalBalanceReference.IInput, "body" | "rate">,
): (
  moment: Omit<IAutoMoviePhysicalBalanceReference.IInput, "body" | "rate">,
  samplePrevious?: ReturnType<typeof AutoMovieCorePhysicalTargetInterval.prepareSample>,
) => IAutoMoviePhysicalBalanceReference.IResult {
  /*
   * The completed fitted balance reference at a replan boundary and the authored
   * placements at that same boundary. A replan in the next interval starts from
   * the previous plan's endpoint; a revision inside the interval starts at the
   * preceding native tick of the previous plan. Without a contiguous previous
   * plan there is no completed reference.
   */
  const { rate } = fixed;
  const { targets } = fixed.body;
  const bones: string[] = fixed.body.profile.segments.map(
    (segment: IAutoMoviePhysicalSegment): string => segment.bone,
  );
  return (
    input: Omit<IAutoMoviePhysicalBalanceReference.IInput, "body" | "rate">,
    samplePrevious?: ReturnType<typeof AutoMovieCorePhysicalTargetInterval.prepareSample>,
  ): IAutoMoviePhysicalBalanceReference.IResult => {
    const previous: IAutoMoviePhysicalTargetInterval.IPlan | undefined =
    input.previous;
    if (previous?.step === input.step - 1)
    return {
      completed: previous.targets,
      before: targets[input.step - 1]!.segments,
    };
    if (previous?.step !== input.step) return undefined;
    const ratio: number = Math.max(
      0,
      Math.min(1, input.start * rate - (input.step - 1)),
    );
    return {
    completed: Object.fromEntries(
      Object.entries(
        (samplePrevious ?? preparePhysicalTargetIntervalSample(previous, rate))(input.start),
      ).map(
        ([bone, goal]: [string, IAutoMovieSamplePhysicalTarget.IResult]): [
          string,
          IAutoMovieRigidTransform,
        ] => [bone, goal.pose],
      ),
    ),
    before: Object.fromEntries(
      bones.map((bone: string): [string, IAutoMovieRigidTransform] => [
        bone,
        preparePhysicalTargetSampler(
          targets[input.step - 1]!.segments[bone]!,
          input.target.segments[bone]!,
          rate,
        )(ratio).pose,
      ]),
    ),
  };
  };
}
