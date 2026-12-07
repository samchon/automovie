import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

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
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(p0, a),
        AutoMovieEngineVector3.scale(m0, b),
      ),
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(p1, c),
        AutoMovieEngineVector3.scale(m1, d),
      ),
    );
}
