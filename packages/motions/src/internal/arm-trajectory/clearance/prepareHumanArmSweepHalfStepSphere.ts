import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmGeometry, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The least signed distance from a segment to a shape its bounding sphere
 * allows: the segment's distance to the sphere's centre, in closed form at
 * the segment's point nearest it, less the radius. The shape lies in the
 * sphere, so every point's distance to it is at least its distance to the
 * centre less the radius, and the segment's, the least over its points, at
 * least this.
 * Parameter shape: The shape.
 * Returns: The reader of the distance at the segment's two ends, world metres;
 * negative where the segment enters the sphere.
 */
export function prepareHumanArmSweepHalfStepSphere(
  shape: IAutoMovieMotionHumanArmGeometry.IShape,
): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number {
  const { centre, radius }: IAutoMovieMotionHumanArmGeometry.IShape = shape;
  return (a: IAutoMovieVector3, b: IAutoMovieVector3): number => {
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
    const length: number = AutoMovieEngineVector3.dot(span, span);
    const u: number =
      length > 0
        ? Math.min(
            1,
            Math.max(
              0,
              AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(centre, a), span) / length,
            ),
          )
        : 0;
    return (
      AutoMovieEngineVector3.distance(centre, AutoMovieEngineVector3.add(a, AutoMovieEngineVector3.scale(span, u))) -
      radius
    );
  };
}
