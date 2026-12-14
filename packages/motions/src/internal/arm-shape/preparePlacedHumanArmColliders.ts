import {
  AutoMovieCorePhysics,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import type { IPlacedHumanArmColliders } from "./IPlacedHumanArmColliders";
import { prepareBoundedHumanArmShape } from "./prepareBoundedHumanArmShape";
import { prepareHumanArmColliderReaders } from "./prepareHumanArmColliderReaders";
import { prepareHumanArmShapeBox } from "./prepareHumanArmShapeBox";

/**
 * The arm's collider shapes and solids at a placement (`IPlacedColliders`).
 * Parameter frame: The frame.
 * Returns: The reader of the shapes and their solids at the arm placed in it.
 */
export function preparePlacedHumanArmColliders(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
) => IPlacedHumanArmColliders {
  const colliders = prepareHumanArmColliderReaders(frame, (collider, shape) => {
    const bounded = prepareBoundedHumanArmShape(
      collider.bone,
      collider.part,
      shape,
      prepareHumanArmShapeBox(shape),
    );
    const solid = prepareSolid(shape);
    const distance = prepareDistance(shape);
    return (pose) => ({ shape: bounded(pose), solid, distance });
  });
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ): IPlacedHumanArmColliders => {
    const shapes: ReturnType<typeof colliders> = colliders(placed);
    const solids: (AutoMovieCorePhysicsGjkTypes.ISolid | undefined)[] = [];
    const distances: (AutoMovieCorePhysics.SegmentDistance | undefined)[] = [];
    return {
      shapes: shapes.map((entry) => entry.shape),
      solid: (index: number): AutoMovieCorePhysicsGjkTypes.ISolid => {
        const placed = shapes[index]!;
        return (solids[index] ??= placed.solid(placed.shape.pose));
      },
      distance: (index: number): AutoMovieCorePhysics.SegmentDistance => {
        const placed = shapes[index]!;
        return (distances[index] ??= placed.distance(placed.shape.pose));
      },
    };
  };
}

function prepareDistance(
  shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
): ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance> {
  try {
    return AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape);
  } catch (error) {
    return () => (): never => {
      throw error; };
  }
}

function prepareSolid(
  shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
): ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeGjkSolid> {
  try {
    return AutoMovieCorePhysics.preparePhysicalShapeGjkSolid(shape);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
