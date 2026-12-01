import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieRandom,
} from "@automovie/interface";

import { humanVariationDrawNormals } from "./AutoMovieMotionHumanVariationDraw";
import { humanReactionSeconds } from "./humanReactionSeconds";

/*
 * A reaction time drawn from one stream.
 * Parameter skill: The skill the range is read at.
 * Parameter range: The reaction's range, seconds.
 * Parameter random: The stream; reads its first uniform.
 * Returns: Seconds, positive.
 */
export function humanReactionDraw(
  skill: IAutoMovieMotionHumanSkill,
  range: IAutoMovieMotionHumanVariation.IRange,
  random: IAutoMovieRandom,
): number {
  return humanReactionSeconds(
    skill,
    range,
    humanVariationDrawNormals({ random, index: 0 }, 1)[0]!,
  );
}
