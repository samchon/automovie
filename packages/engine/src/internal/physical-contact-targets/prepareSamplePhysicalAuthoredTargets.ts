import type {
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import type { ISamplePhysicalAuthoredTargetsAuthoredSampler } from "./ISamplePhysicalAuthoredTargetsAuthoredSampler";
import { preparePhysicalTargetSampler } from "./preparePhysicalTargetSampler";

/**
 * Prepare a body's authored goals.
 * @returns The stage of one interval, given its target and the step that ends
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
    const samplers: ISamplePhysicalAuthoredTargetsAuthoredSampler[] = bones.map(
      (bone: string): ISamplePhysicalAuthoredTargetsAuthoredSampler => ({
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
