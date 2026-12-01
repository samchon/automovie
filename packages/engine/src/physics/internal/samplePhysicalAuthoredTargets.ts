import type {
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalAuthoredTargets,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";
import { preparePhysicalTargetSampler } from "./preparePhysicalTargetSampler";

/*
 * Read the interval's prepared bone samplers, held by the binding from the
 * interval's first tick, with the original authored interpolation clock and
 * rate arithmetic. A target in place of an admitted one is prepared again.
 */
export function samplePhysicalAuthoredTargets(
  body: IAutoMoviePhysicalSimulationInput.IBody,
  target: IAutoMoviePhysicalSimulationInput.ITarget,
  bound: IAutoMovieEnginePhysicalBinding,
  step: number,
  seconds: number,
  rate: number,
): Record<string, IAutoMovieSamplePhysicalTarget.IResult> {
  const from: Record<string, IAutoMovieRigidTransform> =
    body.targets[step - 1]!.segments;
  const at: number = bound.ids.indexOf(body.id);
  let prepared: IAutoMovieSamplePhysicalAuthoredTargets.IPlan | undefined =
    bound.authoredTargets[at];
  if (
    !prepared ||
    prepared.step !== step ||
    prepared.from !== from ||
    prepared.targets !== target.segments ||
    prepared.rate !== rate ||
    prepared.bones.some(
      ({ before, after }, index): boolean =>
        before !== from[body.profile.segments[index]!.bone] ||
        after !== target.segments[body.profile.segments[index]!.bone],
    )
  ) {
    prepared = {
      step,
      rate,
      from,
      targets: target.segments,
      bones: body.profile.segments.map(({ bone }) => ({
        before: from[bone]!,
        after: target.segments[bone]!,
        sample: preparePhysicalTargetSampler(
          from[bone]!,
          target.segments[bone]!,
          rate,
        ),
      })),
    };
    bound.authoredTargets[at] = prepared;
  }
  const fraction: number = Math.max(
    0,
    Math.min(1, seconds * rate - (step - 1)),
  );
  const result: Record<string, IAutoMovieSamplePhysicalTarget.IResult> =
    Object.create(null);
  for (const [index, { sample }] of prepared.bones.entries())
    result[body.profile.segments[index]!.bone] = sample(fraction);
  return result;
}
