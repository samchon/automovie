import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieRandom,
} from "@automovie/interface";

import { prepareHumanVariationDrawNormals } from "./prepareHumanVariationDrawNormals";
import { prepareHumanReactionSeconds } from "./prepareHumanReactionSeconds";

/*
 * A reaction time drawn from one stream.
 * Parameter skill: The skill the range is read at.
 * Parameter range: The reaction's range, seconds.
 * Returns: The reader of the seconds, positive, from the stream; it reads its
 * first uniform.
 */
export function prepareHumanReactionDraw(
  skill: IAutoMovieMotionHumanSkill,
  range: IAutoMovieMotionHumanVariation.IRange,
): (random: IAutoMovieRandom) => number {
  const duration: (z: number) => number = prepareHumanReactionSeconds(
    skill,
    range,
  );
  const normals: ReturnType<typeof prepareHumanVariationDrawNormals> =
    prepareHumanVariationDrawNormals(1);
  return (random: IAutoMovieRandom): number =>
    duration(normals({ random, index: 0 })[0]!);
}
