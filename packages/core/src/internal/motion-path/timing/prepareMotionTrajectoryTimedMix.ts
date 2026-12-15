import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";

/**
 * A reader of an interval's two points and two tangents, each scaled by its
 * coefficient and added.
 */
export function prepareMotionTrajectoryTimedMix(
  p0: IAutoMovieVector3,
  m0: IAutoMovieVector3,
  p1: IAutoMovieVector3,
  m1: IAutoMovieVector3,
): (a: number, b: number, c: number, d: number) => IAutoMovieVector3 {
  return (a: number, b: number, c: number, d: number): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(p0, a),
        AutoMovieCoreVector3.scale(m0, b),
      ),
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(p1, c),
        AutoMovieCoreVector3.scale(m1, d),
      ),
    );
}
