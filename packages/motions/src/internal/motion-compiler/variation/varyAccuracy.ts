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
import type { IHumanVariationFitts as IFitts } from "../../seeded-variation/IHumanVariationFitts";
import { nonnegativeHumanVariationFinding } from "../../seeded-variation/nonnegativeHumanVariationFinding";
import { prepareHumanVariationLaw as prepareLaw } from "../../seeded-variation/prepareHumanVariationLaw";
import { readHumanVariationMechanisms as mechanisms } from "../../seeded-variation/readHumanVariationMechanisms";
import { readHumanVariationRange as read } from "../../seeded-variation/readHumanVariationRange";

/**
 * Read the admitted error bound and aimed movement time following Fitts (1954)
 * and Meyer et al. (1988).
 */
export function varyAccuracy(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.IAccuracy,
): IAutoMovieResult<IAutoMovieMotionHumanVariation.IAccurate, IAutoMovieMotionError, null> {
  const finding: IHumanMotionAbortProps | null =
    nonnegativeHumanVariationFinding("distance", props.distance, "m") ??
    nonnegativeHumanVariationFinding("target", props.target, "m");
  if (finding !== null)
    return refuseHumanMotion({ ...finding, performer: context.subject }, context.offset);
  const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
  const own: IAutoMovieMotionHumanVariation.IMechanisms | undefined =
    mechanisms(context, props.discipline);
  const impulse: IAutoMovieMotionHumanVariation.IRange =
    own?.submovements ?? MECHANISMS.submovements;
  const k: number = read(skill, impulse);
  const fitts: IFitts = prepareLaw(own, skill);
  const duration: number = fitts.prepareDuration(props.target)(props.distance);
  const value: IAutoMovieMotionHumanVariation.IAccurate = {
    duration,
    scatter: (k * props.distance) / duration,
    uses: [
      { key: impulse.key, value: k, source: impulse.source },
      ...fitts.uses,
    ],
  };
  return { success: true, value };
}
