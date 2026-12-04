import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";
import { prepareHumanShapeFramingSphere } from "../../posture/internal/prepareHumanShapeFramingSphere";
import type { ReadBoundedHumanArmShape } from "./ReadBoundedHumanArmShape";

/*
 * A placed shape with its bounding sphere (`prepareHumanShapeFramingSphere`).
 * Parameter bone: The bone its segment rides on.
 * Parameter part: The audit's part, -1 for another body's.
 * Parameter shape: The shape.
 * Parameter hullBox: The static hull's extrema, when prepared by its frame.
 * Returns: The reader of the shape at the segment's world pose.
 */
export function prepareBoundedHumanArmShape(
  bone: IAutoMovieMotionHumanArmGeometry.Segment,
  part: number,
  shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
  hullBox?: IAutoMovieMotionHumanArmGeometry.IShape["hullBox"],
): ReadBoundedHumanArmShape {
  // Its bounding sphere is the clearance reading's own
  // (`prepareHumanShapeFramingSphere`).
  const sphere: ReturnType<typeof prepareHumanShapeFramingSphere> =
    prepareHumanShapeFramingSphere(shape);
  return (
    pose: IAutoMovieMotionHumanColliders.IPlaced["pose"],
  ): IAutoMovieMotionHumanArmGeometry.IShape => ({
    bone,
    part,
    pose,
    shape,
    ...(hullBox === undefined ? {} : { hullBox }),
    ...sphere(pose),
  });
}
