import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { HumanSkill } from "../../skill/internal/HumanSkill";

/*
 * A reaction time at a combined draw.
 * Parameter skill: The skill the range is read at, on the range's axis.
 * Parameter range: The reaction's range, seconds.
 * Parameter z: The draw in spreads, of unit variance before truncation.
 * Returns: Seconds, positive.
 */
export function humanReactionSeconds(
  skill: IAutoMovieMotionHumanSkill,
  range: IAutoMovieMotionHumanVariation.IRange,
  z: number,
): number {
  const axis: IAutoMovieProficiency.Axis = range.axis ?? "path";
  const mean: number = HumanSkill.quantity(
    skill,
    axis,
    range.novice,
    range.elite,
  );
  const cv: number =
    range.scatter === undefined
      ? 0
      : HumanSkill.quantity(skill, axis, range.scatter[0], range.scatter[1]);
  const spread: number = Math.sqrt(Math.log(1 + cv * cv));
  return mean * Math.exp(spread * z - (spread * spread) / 2);
}
