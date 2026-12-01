import type {
  IAutoMovieActorContext,
  IAutoMovieActorWorldFrame,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/*
 * A turn about +Y, in degrees.
 */
const turnAboutUp: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

/*
 * Read the actor context's staged metre position and +Y heading as a rigid
 * world frame. The position is borrowed; rotation is a fresh quaternion. Scale
 * is absent from this synthesis context.
 */
export function actorContextWorldFrame(
  context: IAutoMovieActorContext,
): IAutoMovieActorWorldFrame {
  return {
    position: context.position,
    rotation: turnAboutUp(context.facingDeg),
    facingDeg: context.facingDeg,
  };
}
