import type { IAutoMovieProjectileFirstContact } from "@automovie/interface";
import { AutoMovieEnginePhysicalProjectile } from "../../physics/AutoMovieEnginePhysicalProjectile";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import type { ISceneFlightData } from "./ISceneFlightData";
import { SCENE_HIT } from "./SCENE_HIT";
import { sceneHits } from "./sceneHits";

export function firstSceneContact(
  flight: AutoMovieEngineMotionBallistic.ISceneFlight,
  data: ISceneFlightData,
  colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
  span: IAutoMovieProjectileFirstContact.ISpan,
  thickness: number,
): AutoMovieEngineMotionBallistic.ISceneHit | null {
  if (!(span.start >= 0 && span.end <= data.duration))
    throw new RangeError("Ball contact requires a search on the bound leg.");
  const { hit, projectile }: AutoMovieEnginePhysicalProjectile.IFlightContact =
    AutoMovieEnginePhysicalProjectile.firstContactFlight(
      data.projectile,
      colliders,
      span,
      { thickness, radius: data.radius },
    );
  if (hit === null || hit.normal === undefined || hit.collider === undefined)
    return null;
  const witnessed: AutoMovieEngineMotionBallistic.ISceneHit = Object.freeze<AutoMovieEngineMotionBallistic.ISceneHit>({
    [SCENE_HIT]: true,
    time: hit.time,
    point: Object.freeze({ ...hit.point }),
    normal: Object.freeze({ ...hit.normal }),
    collider: hit.collider,
  });
  sceneHits.set(witnessed, { flight, projectile, duration: data.duration });
  return witnessed;
}
