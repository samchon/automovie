import { AutoMovieEnginePhysicalShapeRay } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanColliderDistance } from "../../internal/collider-distance/prepareHumanColliderDistance";
import type { IHumanTrunkReading } from "../trunk-pose/IHumanTrunkReading";
import type { IHumanTrunkSurface } from "../trunk-pose/IHumanTrunkSurface";

/*
 * A world ray's hit on a casting trunk reading's midline colliders, throwing
 * when it misses within the reading's reach.
 */
export function prepareCastHumanTrunk(
  reading: IHumanTrunkReading,
): (from: IAutoMovieVector3, toward: IAutoMovieVector3) => IHumanTrunkSurface {
  const segment: (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanColliders.IDistance = prepareHumanColliderDistance(
    reading.colliders,
  );
  const distance: (
    point: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanColliders.IDistance = (
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanColliders.IDistance => segment(point, point);
  return (
    from: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): IHumanTrunkSurface => {
    const hit:
      | AutoMovieEnginePhysicalShapeRay.IHit<IAutoMovieMotionHumanColliders.IDistance>
      | undefined = AutoMovieEnginePhysicalShapeRay.cast(
        distance,
        from,
        toward,
        reading.reach,
      );
    if (hit === undefined)
      throw new Error(
        `No trunk surface lies along the ray from (${from.x.toFixed(3)}, ${from.y.toFixed(3)}, ${from.z.toFixed(3)}) m`,
      );
    return { point: hit.point, normal: hit.normal };
  };
}
