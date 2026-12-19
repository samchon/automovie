import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { HUMAN_VARIATION_MECHANISMS as MECHANISMS } from "../../seeded-variation/HUMAN_VARIATION_MECHANISMS";
import { prepareHumanReactionSeconds } from "../../seeded-variation/prepareHumanReactionSeconds";
import { prepareHumanVariationDraw as prepareDraw } from "../../seeded-variation/prepareHumanVariationDraw";
import { readHumanVariationMechanisms as mechanisms } from "../../seeded-variation/readHumanVariationMechanisms";

/** Read the seeded response delay for the supplied stimulus. */
export function varyReaction(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.IReaction,
): IAutoMovieMotionHumanVariation.IReacted {
  const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
  const sense: keyof IAutoMovieMotionHumanVariation.IReactions =
    props.sense ?? "seen";
  const bands: IAutoMovieMotionHumanVariation.IReactions | undefined =
    mechanisms(context, props.discipline)?.reaction;
  const range: IAutoMovieMotionHumanVariation.IRange =
    sense === "seen"
      ? (bands?.seen ?? MECHANISMS.reaction.seen)
      : sense === "heard"
        ? (bands?.heard ?? MECHANISMS.reaction.heard)
        : (bands?.touch ?? MECHANISMS.reaction.touch);
  const duration: number = prepareHumanReactionSeconds(
    skill,
    range,
  )(
    prepareDraw(
      context,
      range,
      props.stimulus === undefined
        ? range.key
        : `${range.key}:${props.stimulus}`,
    )(props.repeat ?? 0),
  );
  return {
    delay: duration,
    uses: [{ key: range.key, value: duration, source: range.source }],
  };
}
