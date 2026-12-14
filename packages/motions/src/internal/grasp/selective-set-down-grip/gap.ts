import { AutoMovieCorePhysics } from "@automovie/core";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type {
  IHumanColliderPlacementPlaced,
} from "../../collider-placement/IHumanColliderPlacementPlaced";

/** The signed distance between the hand's placed parts and a box. */
export function gap(
  segment: IHumanColliderPlacementPlaced,
  frame: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): number {
  return Math.min(
    ...segment.shapes.map((s): number =>
      AutoMovieCorePhysics.preparePhysicalShapePairDistance(s, shape)(
        segment.pose,
        frame,
      ),
    ),
  );
}
