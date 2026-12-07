import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

/** Add the physical spin channel only when the launch supplies it. */
export function withSpin(
  translation: (t: number) => AutoMovieEngineMotionBallistic.IState,
  spinAt: ((t: number) => IAutoMovieVector3) | undefined,
): (t: number) => AutoMovieEngineMotionBallistic.IState {
  if (spinAt === undefined) return translation;
  return (t: number): AutoMovieEngineMotionBallistic.IState => ({
    ...translation(t),
    angular: spinAt(t),
  });
}
