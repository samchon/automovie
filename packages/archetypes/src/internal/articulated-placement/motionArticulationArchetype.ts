import type { IAutoMovieAffordance } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { copyMotionArticulation } from "./copyMotionArticulation";
import { prepareMotionArticulation } from "./prepareMotionArticulation";

/** Creates a caller-owned rigid motion for the supplied travel. */
export function motionArticulationArchetype(
  affordance: IAutoMovieAffordance,
  travel: number,
): AutoMovieArchetypeFrame.IMotion {
  return (
    prepareMotionArticulation(affordance)?.(travel) ??
    copyMotionArticulation(AutoMovieArchetypeFrame.STILL)
  );
}
