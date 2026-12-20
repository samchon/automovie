import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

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
    AutoMovieGeometryVector3.add(
      AutoMovieGeometryVector3.add(
        AutoMovieGeometryVector3.scale(p0, a),
        AutoMovieGeometryVector3.scale(m0, b),
      ),
      AutoMovieGeometryVector3.add(
        AutoMovieGeometryVector3.scale(p1, c),
        AutoMovieGeometryVector3.scale(m1, d),
      ),
    );
}
