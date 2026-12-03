import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { placeOverHeadPath } from "../../dressing/internal/placeOverHeadPath";

/** Bind the solid shape pairs of a rigid wearable and a stationary body. */
export function prepareHumanOverHeadClearance(
  shapes: readonly IAutoMoviePhysicalShape[],
  obstacles: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): placeOverHeadPath.ISweep {
  const witnesses = shapes.flatMap((shape) => obstacles.flatMap(({ pose, shapes }) =>
    shapes.map((obstacle) => ({
      pose,
      distance: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(shape, obstacle),
    })),
  ));
  const bounds = shapes.map((shape) =>
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(IDENTITY),
  );
  return {
    gap(frame: IAutoMovieRigidTransform): number {
      let gap: number = Infinity;
      for (const { pose, distance } of witnesses) gap = Math.min(gap, distance(frame, pose));
      return gap;
    },
    radius(pivot: IAutoMovieVector3): number {
      return Math.max(0, ...bounds.map(({ min, max }): number => Math.hypot(
        Math.max(Math.abs(min.x - pivot.x), Math.abs(max.x - pivot.x)),
        Math.max(Math.abs(min.y - pivot.y), Math.abs(max.y - pivot.y)),
        Math.max(Math.abs(min.z - pivot.z), Math.abs(max.z - pivot.z)),
      )));
    },
  };
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
