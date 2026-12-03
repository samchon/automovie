import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { placeOverHeadPath } from "../../dressing/internal/placeOverHeadPath";

/** Bind the stationary shape pairs and the sweep radius about the prop origin. */
export function prepareHumanOverHeadClearance(
  shapes: readonly IAutoMoviePhysicalShape[],
  obstacles: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): placeOverHeadPath.ISweep {
  const witnesses = shapes.flatMap((shape) =>
    obstacles.flatMap(({ pose, shapes }) =>
      shapes.map((obstacle) => ({
        pose,
        distance: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
          shape,
          obstacle,
        ),
      })),
    ),
  );
  const radius: number = Math.max(0, ...shapes.map((shape): number => {
    const { min, max }: IAutoMoviePhysicalShapeBounds.IResult =
      AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(IDENTITY);
    return Math.hypot(
      Math.max(Math.abs(min.x), Math.abs(max.x)),
      Math.max(Math.abs(min.y), Math.abs(max.y)),
      Math.max(Math.abs(min.z), Math.abs(max.z)),
    );
  }));
  return {
    gap(frame: IAutoMovieRigidTransform): number {
      let gap: number = Infinity;
      for (const { pose, distance } of witnesses) gap = Math.min(gap, distance(frame, pose));
      return gap;
    },
    radius: (): number => radius,
  };
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
