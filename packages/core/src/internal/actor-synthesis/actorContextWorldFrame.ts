import type {
  IAutoMovieActorContext,
  IAutoMovieActorWorldFrame,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";

/**
 * Read the actor context's staged metre position and +Y heading as a rigid
 * world frame. The position is borrowed; rotation is a fresh quaternion. Scale
 * is absent from this synthesis context.
 */
export function actorContextWorldFrame(
  context: IAutoMovieActorContext,
): IAutoMovieActorWorldFrame {
  return {
    position: context.position,
    rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      context.facingDeg,
    ),
    facingDeg: context.facingDeg,
  };
}
