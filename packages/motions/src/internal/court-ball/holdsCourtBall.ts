import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";

/** Test whether the performer holds a portable spherical prop at entry. */
export function holdsCourtBall(
  context: IAutoMovieMotionHumanActionContext,
  ball: string,
): boolean {
  return AutoMovieMotionHumanFrame.affords(context, {
    prop: ball,
    ball: true,
    time: 0,
  });
}
