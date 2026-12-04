import type {
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import { preparePhysicalTargetSampler } from "../../physics/internal/preparePhysicalTargetSampler";

/*
 * Prepare a body's authored goals.
 * Returns: The stage of one interval, given its target and the step that ends
 * it; its reader samples every bone with the original authored interpolation
 * clock and rate arithmetic.
 */
export function prepareSamplePhysicalAuthoredTargets(
  body: IAutoMoviePhysicalSimulationInput.IBody,
  rate: number,
): (
  target: IAutoMoviePhysicalSimulationInput.ITarget,
  step: number,
) => (t: number) => Record<string, IAutoMovieSamplePhysicalTarget.IResult> {
  const bones: string[] = body.profile.segments.map(({ bone }): string => bone);
  return (
    target: IAutoMoviePhysicalSimulationInput.ITarget,
    step: number,
  ): ((t: number) => Record<
    string,
    IAutoMovieSamplePhysicalTarget.IResult
  >) => {
    const from: Record<string, IAutoMovieRigidTransform> =
      body.targets[step - 1]!.segments;
    const samplers: IAuthoredSampler[] = bones.map(
      (bone: string): IAuthoredSampler => ({
        bone,
        sample: preparePhysicalTargetSampler(
          from[bone]!,
          target.segments[bone]!,
          rate,
        ),
      }),
    );
    return (
      t: number,
    ): Record<string, IAutoMovieSamplePhysicalTarget.IResult> => {
      const ratio: number = Math.max(0, Math.min(1, t * rate - (step - 1)));
      const result: Record<string, IAutoMovieSamplePhysicalTarget.IResult> =
        {};
      for (const { bone, sample } of samplers) result[bone] = sample(ratio);
      return result;
    };
  };
}

/*
 * One bone's motion over the interval.
 */
interface IAuthoredSampler {
  bone: string;
  sample: (ratio: number) => IAutoMovieSamplePhysicalTarget.IResult;
}
