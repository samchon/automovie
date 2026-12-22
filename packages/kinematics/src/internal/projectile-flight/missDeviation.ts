import { AutoMovieGeometryUnitStepOperations as Unit } from "@automovie/geometry";
import type { IAutoMovieMotionHumanQuantityScattered as Scattered } from "@automovie/interface";

import { proficiencyShare } from "../human-selection/proficiencyShare";
import type { IThrower } from "./IThrower";

/** The standard deviation of a scattered quantity at the thrower's skill, or null when no skill settles it. */
export function missDeviation(deviation: Scattered["deviation"], { skill }: IThrower): number | null {
  if (typeof deviation === "number") return deviation;
  const { range, skill: stated, share = 1 } = deviation;
  const axis: NonNullable<typeof range.axis> = range.axis ?? "path";
  const level: number | null = stated ? Unit.smoothstep(stated.axes[axis]) : skill ? proficiencyShare(skill, axis) : null;
  return level === null ? null : share * (range.novice + (range.elite - range.novice) * level);
}
