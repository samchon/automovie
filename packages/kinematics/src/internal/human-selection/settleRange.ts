import { AutoMovieGeometryUnitStepOperations as Unit } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhasesRanged,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { proficiencyShare } from "./proficiencyShare";

/**
 * Read a novice-to-elite range at a skill, before any scatter.
 *
 * The skill a declaration states replaces the performer's own.
 *
 * @returns The value, or undefined when no skill settles it.
 */
export function settleRange(
  { range, skill, share = 1 }: Pick<Context.IData<IAutoMovieMotionHumanPhasesRanged>, "range" | "skill" | "share">,
  proficiency: Context.IData<IAutoMovieProficiency> | undefined,
): number | undefined {
  const axis: IAutoMovieProficiency.Axis = range.axis ?? "path";
  const level: number | undefined = skill
    ? Unit.smoothstep(skill.axes[axis])
    : proficiency && proficiencyShare(proficiency, axis);
  return level === undefined
    ? undefined
    : share * (range.novice + (range.elite - range.novice) * level);
}
