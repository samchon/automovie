import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import { prepareBoundedHumanArmShape } from "./prepareBoundedHumanArmShape";
import { prepareHumanArmColliderPose } from "./prepareHumanArmColliderPose";

/**
 * The arm's own colliders placed where coordinates put it, as shapes another
 * arm is read against.
 * Parameter at: The frame.
 * Returns: The reader of the shapes, in the order of the frame's colliders,
 * at the arm placed.
 */
export function prepareHumanArmColliderReaders<Shape>(
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
  prepareShape: IHumanArmShapesShapePlacement<Shape>,
): (placed: IAutoMovieMotionHumanArmGeometry.IPlaced) => Shape[];

export function prepareHumanArmColliderReaders(
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
) => IAutoMovieMotionHumanArmGeometry.IShape[];

export function prepareHumanArmColliderReaders<Shape>(
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
  prepareShape: IHumanArmShapesShapePlacement<Shape | IAutoMovieMotionHumanArmGeometry.IShape> =
    (collider, shape) => prepareBoundedHumanArmShape(
      collider.bone,
      collider.part,
      shape,
    ),
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
) => (Shape | IAutoMovieMotionHumanArmGeometry.IShape)[] {
  const placers = at.colliders.map(
    (
      c: IAutoMovieMotionHumanArmGeometry.IFrameCollider,
    ) => ({
      pose: prepareHumanArmColliderPose(c),
      shapes: c.shapes.map((shape) => prepareShape(c, shape)),
    }),
  );
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ): (Shape | IAutoMovieMotionHumanArmGeometry.IShape)[] => {
    const out: (Shape | IAutoMovieMotionHumanArmGeometry.IShape)[] = [];
    for (const placer of placers) {
      const pose: IAutoMovieMotionHumanColliders.IPlaced["pose"] =
        placer.pose(placed);
      for (const bounded of placer.shapes) out.push(bounded(pose));
    }
    return out;
  };
}

/**
 * A collider of the arm as its placements read it.
 */
type IHumanArmShapesShapePlacement<Shape> = (
  collider: IAutoMovieMotionHumanArmGeometry.IFrameCollider,
  shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
) => (pose: IAutoMovieMotionHumanColliders.IPlaced["pose"]) => Shape;
