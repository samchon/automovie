import type { AutoMovieEnginePhysicsGjkTypes } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import {
  preparePlacedHumanArmColliders,
  type IPlacedHumanArmColliders,
} from "../../arm-shape/HumanArmShapes";

/**
 * An arm's own collider shapes placed, as convex solids, by the audit part
 * each belongs to.
 * Parameter frame: The frame.
 * Returns: The reader of the solids by part, in the frame's collider order, at
 * the arm placed in it.
 */
export function prepareHumanArmLinkShapes(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  existing?: IPlacedHumanArmColliders,
) => (AutoMovieEnginePhysicsGjkTypes.ISolid[] | undefined)[] {
  // The placement's own solids (`HumanArmShapes.preparePlacedColliders`), in
  // the same collider and shape order.
  const colliders: ReturnType<typeof preparePlacedHumanArmColliders> =
    preparePlacedHumanArmColliders(frame);
  // Each part's solids by their places in that order.
  const places: (readonly number[] | undefined)[] = [];
  let count: number = 0;
  for (const collider of frame.colliders) {
    const start: number = count;
    count += collider.shapes.length;
    if (collider.shapes.length !== 0)
      places[collider.part] = [
        ...(places[collider.part] ?? []),
        ...collider.shapes.map((_: unknown, s: number): number => start + s),
      ];
  }
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    existing?: IPlacedHumanArmColliders,
  ): (AutoMovieEnginePhysicsGjkTypes.ISolid[] | undefined)[] => {
    const { solid }: IPlacedHumanArmColliders = existing ?? colliders(placed);
    return places.map(
      (
        list: readonly number[] | undefined,
      ): AutoMovieEnginePhysicsGjkTypes.ISolid[] | undefined =>
        list?.map(
          (index: number): AutoMovieEnginePhysicsGjkTypes.ISolid =>
            solid(index),
        ),
    );
  };
}
