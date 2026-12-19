import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { HUMAN_VARIATION_MECHANISMS as MECHANISMS } from "../../seeded-variation/HUMAN_VARIATION_MECHANISMS";
import { readHumanVariationMechanisms as mechanisms } from "../../seeded-variation/readHumanVariationMechanisms";
import { readHumanVariationRange as read } from "../../seeded-variation/readHumanVariationRange";

/** Read the preparation time before a planned movement. */
export function varyAnticipation(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.IAnticipation,
): IAutoMovieMotionHumanVariation.IAnticipated {
  const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
  const own: IAutoMovieMotionHumanVariation.IMechanisms | undefined =
    mechanisms(context, props.discipline);
  const preparing: IAutoMovieMotionHumanVariation.IRange =
    own?.anticipation ?? MECHANISMS.anticipation;
  const resting: IAutoMovieMotionHumanVariation.IRange =
    own?.quietEye ?? MECHANISMS.quietEye;
  const posture: number = read(skill, preparing);
  const gaze: number = read(skill, resting);
  return {
    posture,
    gaze,
    uses: [
      { key: preparing.key, value: posture, source: preparing.source },
      { key: resting.key, value: gaze, source: resting.source },
    ],
  };
}
