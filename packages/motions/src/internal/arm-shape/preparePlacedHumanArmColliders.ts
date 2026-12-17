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
import { prepareHumanArmShapeBoxDistance } from "./prepareHumanArmShapeBoxDistance";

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
    // Bind the local hull once, only if an arm pair survives sphere screening.
    let project: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeBounds> | undefined;
    const bounds = (pose: IAutoMovieMotionHumanColliders.IPlaced["pose"]) =>
      (project ??= AutoMovieCorePhysics.preparePhysicalShapeBounds(shape))(pose);
    return (pose) => ({ shape: bounded(pose), solid, distance, bounds });
  });
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ): IPlacedHumanArmColliders => {
    const shapes: ReturnType<typeof colliders> = colliders(placed);
    const solids: (AutoMovieCorePhysicsGjkTypes.ISolid | undefined)[] = [];
    const distances: (AutoMovieCorePhysics.SegmentDistance | undefined)[] = [];
    // Both reverse body contacts and two-arm crossings read this placement.
    const bounds: ReturnType<IPlacedHumanArmColliders["bounds"]>[] = [];
    const boxes: ReturnType<IPlacedHumanArmColliders["boxDistance"]>[] = [];
    return {
      bounds: (index) => {
        const placed = shapes[index]!;
        return (bounds[index] ??= placed.bounds(placed.shape.pose));
      },
      boxDistance: (index) =>
        (boxes[index] ??= prepareHumanArmShapeBoxDistance(shapes[index]!.shape)),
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
