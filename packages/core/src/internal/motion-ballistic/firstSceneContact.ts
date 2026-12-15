import type { IAutoMovieProjectileFirstContact } from "@automovie/interface";

import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";
import { AutoMovieCorePhysicalProjectile } from "../../physics/dynamics/AutoMovieCorePhysicalProjectile";
import type { ISceneFlightData } from "./ISceneFlightData";
import { SCENE_HIT } from "./SCENE_HIT";

export function firstSceneContact(
  flight: AutoMovieCoreMotionBallistic.ISceneFlight,
  data: ISceneFlightData,
  colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
  span: IAutoMovieProjectileFirstContact.ISpan,
  thickness: number,
): AutoMovieCoreMotionBallistic.ISceneHit | null {
  if (span.start < 0 || span.end > data.duration)
    throw new RangeError("Ball contact requires a search on the bound leg.");
  const { hit, projectile }: AutoMovieCorePhysicalProjectile.IFlightContact =
    AutoMovieCorePhysicalProjectile.firstContactFlight(
      data.projectile,
      colliders,
      span,
      { thickness, radius: data.radius },
    );
  if (hit === null || hit.normal === undefined || hit.collider === undefined)
    return null;
  return Object.freeze<AutoMovieCoreMotionBallistic.ISceneHit>(
    Object.defineProperty(
      {
        time: hit.time,
        point: Object.freeze({ ...hit.point }),
        normal: Object.freeze({ ...hit.normal }),
        collider: hit.collider,
      },
      SCENE_HIT,
      {
        value: { flight, projectile, duration: data.duration },
      },
    ) as AutoMovieCoreMotionBallistic.ISceneHit,
  );
}
