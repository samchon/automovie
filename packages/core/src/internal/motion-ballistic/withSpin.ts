import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";

/** Add the physical spin channel only when the launch supplies it. */
export function withSpin(
  translation: (t: number) => AutoMovieCoreMotionBallistic.IState,
  spinAt: ((t: number) => IAutoMovieVector3) | undefined,
): (t: number) => AutoMovieCoreMotionBallistic.IState {
  if (spinAt === undefined) return translation;
  return (t: number): AutoMovieCoreMotionBallistic.IState => ({
    ...translation(t),
    angular: spinAt(t),
  });
}
