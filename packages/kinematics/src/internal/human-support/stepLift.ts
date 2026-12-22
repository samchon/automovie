import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { ISupportInput } from "./ISupportInput";
import { supportLength } from "./supportLength";

/** Read the declared height of a swing, or the sourced one the action observes. */
export function stepLift(
  lift: Base.IFootwork<string>["lift"], { row, rig }: Pick<ISupportInput, "row" | "rig">,
): IAutoMovieResult<number, IAutoMovieCompilerFinding, null> {
  let metres: number | undefined;
  if (lift !== undefined) metres = supportLength(lift, rig, row.performer);
  else {
    const use = row.defaults.find(({ key }): boolean => key === "step.clearance");
    if (use && use.unit === "m" && typeof use.value === "number" && use.source.type !== "provisional" &&
        (use.source.type === "cited" ? use.source.citation : use.source.formula).trim()) metres = use.value;
  }
  if (metres === undefined || metres <= 0)
    return motionFailure("motion.footwork", metres === undefined ? "service" : "range", metres ?? null,
      "a positive swing height", metres === undefined ? "Missing explicit lift or sourced step.clearance."
        : "The foot would not leave the floor.", ["props", "lift"]);
  return { success: true, value: metres };
}
