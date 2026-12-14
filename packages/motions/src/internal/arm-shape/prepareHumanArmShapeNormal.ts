import {
  AutoMovieCorePhysics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One shape's outward normal at a point near it: the gradient of its distance
 * there (`physicalShapeNormal`).
 * Parameter at: The frame.
 * Parameter shape: The shape's index.
 * Returns: The reader of the unit normal at the point.
 */
export function prepareHumanArmShapeNormal(
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
  shape: number,
): (p: IAutoMovieVector3) => IAutoMovieVector3 {
  const s: IAutoMovieMotionHumanArmGeometry.IShape = at.shapes[shape]!;
  const normal =
    AutoMovieCorePhysics.preparePhysicalShapeNormal(s.shape)(s.pose);
  return (p: IAutoMovieVector3): IAutoMovieVector3 =>
    normal(
      p,
      AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.subtract(p, s.centre),
      ),
    );
}
