import { AutoMovieEnginePhysicalShapeRay } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanColliderDistance } from "../../posture/internal/prepareHumanColliderDistance";
import type { IHumanTrunkReading } from "./IHumanTrunkReading";
import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";

/*
 * A world ray's hit on a casting trunk reading's midline colliders, throwing
 * when it misses within the reading's reach.
 */
export function castHumanTrunk(
  reading: IHumanTrunkReading,
  from: IAutoMovieVector3,
  toward: IAutoMovieVector3,
): IHumanTrunkSurface {
  // The posture owner's distance reader is prepared at the cast: it has no
  // form reading placed colliders as data.
  const segment: (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanColliders.IDistance = prepareHumanColliderDistance(
    reading.colliders,
  );
  const hit:
    | AutoMovieEnginePhysicalShapeRay.IHit<IAutoMovieMotionHumanColliders.IDistance>
    | undefined = AutoMovieEnginePhysicalShapeRay.cast(
    (point: IAutoMovieVector3): IAutoMovieMotionHumanColliders.IDistance =>
      segment(point, point),
    from,
    toward,
    reading.reach,
  );
  if (hit === undefined)
    throw new Error(
      `No trunk surface lies along the ray from (${from.x.toFixed(3)}, ${from.y.toFixed(3)}, ${from.z.toFixed(3)}) m`,
    );
  return { point: hit.point, normal: hit.normal };
}
