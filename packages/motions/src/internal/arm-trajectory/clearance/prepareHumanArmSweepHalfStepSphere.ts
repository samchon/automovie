import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare the least signed distance from a segment to a shape's bound sphere.
 *
 * It is the segment's closed-form distance to the sphere's centre less the
 * radius. The shape lies in the sphere, so the segment's distance to the
 * shape is at least this.
 *
 * @param shape The shape.
 * @returns The reader of the distance at the segment's two ends, world
 *   metres; negative where the segment enters the sphere.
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
