import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanMotionAbortProps } from "../../human-refusal-diagnostics/IHumanMotionAbortProps";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { HUMAN_VARIATION_MECHANISMS as MECHANISMS } from "../../seeded-variation/HUMAN_VARIATION_MECHANISMS";
import { HUMAN_VARIATION_STROKES as STROKES } from "../../seeded-variation/HUMAN_VARIATION_STROKES";
import type { IHumanSubmovementSpan } from "../../seeded-variation/IHumanSubmovementSpan";
import type { IHumanVariationFitts as IFitts } from "../../seeded-variation/IHumanVariationFitts";
import { humanSubmovement } from "../../seeded-variation/humanSubmovement";
import { nonnegativeHumanVariationFinding } from "../../seeded-variation/nonnegativeHumanVariationFinding";
import { positiveHumanVariationFinding } from "../../seeded-variation/positiveHumanVariationFinding";
import { prepareHumanVariationInstance as prepareInstance } from "../../seeded-variation/prepareHumanVariationInstance";
import { prepareHumanVariationLaw as prepareLaw } from "../../seeded-variation/prepareHumanVariationLaw";
import { readHumanVariationMechanisms as mechanisms } from "../../seeded-variation/readHumanVariationMechanisms";
import { readHumanVariationRange as read } from "../../seeded-variation/readHumanVariationRange";

/**
 * Partition an admitted aimed movement into timed correction strokes.
 *
 * Aimed-movement timing and stochastic optimized-submovement spread follow
 * Fitts (1954), "The information capacity of the human motor system in
 * controlling the amplitude of movement", and Meyer, Abrams, Kornblum, Wright,
 * Smith (1988), "Optimality in human motor performance: ideal control of rapid
 * aimed movements", sampled from the compiler's deterministic RNG stream.
 */
export function varySubmovements(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.ISubmovements,
): IAutoMovieResult<IAutoMovieMotionHumanVariation.IMovement, IAutoMovieMotionError, null> {
  const finding: IHumanMotionAbortProps | null =
    nonnegativeHumanVariationFinding("distance", props.distance, "m") ??
    nonnegativeHumanVariationFinding("target", props.target, "m") ??
    positiveHumanVariationFinding("duration", props.duration);
  if (finding !== null)
    return refuseHumanMotion({ ...finding, performer: context.subject }, context.offset);
  const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
  const own: IAutoMovieMotionHumanVariation.IMechanisms | undefined =
    mechanisms(context, props.discipline);
  const impulse: IAutoMovieMotionHumanVariation.IRange =
    own?.submovements ?? MECHANISMS.submovements;
  const k: number = read(skill, impulse);
  const undershoot: IAutoMovieMotionHumanVariation.IRange =
    own?.undershoot ?? MECHANISMS.undershoot;
  const under: number = read(skill, undershoot);
  const fitts: IFitts = prepareLaw(own, skill);
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [
    { key: impulse.key, value: k, source: impulse.source },
    { key: undershoot.key, value: under, source: undershoot.source },
    ...fitts.uses,
  ];
  if (props.distance === 0)
    return { success: true, value: humanSubmovement([{ amplitude: 0, duration: props.duration }], uses) };
  const durationOf: (distance: number) => number = fitts.prepareDuration(
    props.target,
  );
  const drawn: (index: number) => number = prepareInstance(
    context,
    `${props.key}/stroke`,
  );
  const goal: number = props.target / 2;
  const kept: number = 1 - under;
  const strokes: IHumanSubmovementSpan[] = [];
  let left: number = props.distance;
  for (let i: number = 0; i < STROKES; ++i) {
    const duration: number = durationOf(Math.abs(left));
    if (i === STROKES - 1 || Math.abs(left) <= goal) {
      strokes.push({ amplitude: left, duration });
      break;
    }
    const sigma: number = (k * Math.abs(left)) / duration;
    const covered: number = left * kept + sigma * drawn(i);
    strokes.push({ amplitude: covered, duration });
    left -= covered;
    if (Math.abs(left) <= goal) break;
  }
  const last: IHumanSubmovementSpan = strokes.at(-1)!;
  const residual: number =
    props.distance -
    strokes.reduce((sum: number, s: IHumanSubmovementSpan): number => sum + s.amplitude, 0);
  last.amplitude += residual;
  const value: IAutoMovieMotionHumanVariation.IMovement = humanSubmovement(
    strokes.map(
      (s: IHumanSubmovementSpan): IHumanSubmovementSpan => ({
        amplitude: s.amplitude / props.distance,
        duration: s.duration,
      }),
    ),
    uses,
  );
  return { success: true, value };
}
