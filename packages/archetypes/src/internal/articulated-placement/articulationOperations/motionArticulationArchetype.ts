import type { IAutoMovieAffordance } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import { prepareMotion } from "./prepareMotion";
import { copyMotion } from "./copyMotion";

/** Creates a caller-owned rigid motion for the supplied travel. */
export function motionArticulationArchetype(
  affordance: IAutoMovieAffordance,
  travel: number,
): AutoMovieArchetypeFrame.IMotion {
  return (
    prepareMotion(affordance)?.(travel) ??
    copyMotion(AutoMovieArchetypeFrame.STILL)
  );
}
