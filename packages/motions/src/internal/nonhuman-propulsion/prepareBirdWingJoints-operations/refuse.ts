import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { AutoMovieMotionBird } from "../../../entity/AutoMovieMotionBird";

/** Report the input that prevents the rig from showing the wing law. */
export function refuse(
  axis: string,
  value: unknown,
  fix: string,
  feasible: IAutoMovieMotionTrajectory.IRange | null = null,
): AutoMovieMotionBird.IJointRefusal {
  return { success: false, type: "wing-joint", axis, value, feasible, fix };
}
