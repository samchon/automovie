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
 * Returns: The reader of the seconds, positive, from the draw in spreads, of
 * unit variance before truncation.
 */
export function prepareHumanReactionSeconds(
  skill: IAutoMovieMotionHumanSkill,
  range: IAutoMovieMotionHumanVariation.IRange,
): (z: number) => number {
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
  const half: number = (spread * spread) / 2;
  return (z: number): number => mean * Math.exp(spread * z - half);
}
