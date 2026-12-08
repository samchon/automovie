import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";

import type { IQuadrupedHoofTrackStance } from "./IQuadrupedHoofTrackStance";

/*
 * A world-anchored swing's path between its footholds, the same path the
 * one-dimensional track gives a straight trajectory.
 *
 * The lifting foothold is read in the body frame of its release and the landing
 * foothold in the body frame of its touchdown; the swing blends the two there
 * by its eased share and the current body carries the blend, so the hoof moves
 * under the body as the body moves on, not along a world chord the body
 * outruns. On a straight trajectory both footholds sit at fixed offsets in the body
 * frame, so this is exactly the one-dimensional track's swing. Its height
 * follows the world chord between the footholds, so ground it rises over keeps
 * its world height. At both ends the hoof is on the ground and at rest in the
 * world: the world chord between the footholds gives way to the body-carried
 * path by weight, nil at both ends, as the one-dimensional track's does, so a
 * hoof never drags on the ground it leaves or meets.
 */
/**
 * The body's placement when a stance releases its hoof.
 * @param stance The stance.
 * @returns Its release placement: read at release when the stance has it,
 * else its touchdown placement carried along its own heading by the
 * stance's travel, as a straight stance moves.
 */
export function releaseQuadrupedSwingChord(
  stance: IQuadrupedHoofTrackStance,
): IAutoMovieTransform {
  return (
    stance.lifted ?? {
      ...stance.landed.placement,
      translation: AutoMovieEngineVector3.add(
        stance.landed.placement.translation,
        AutoMovieEngineQuaternion.rotateVector(stance.landed.placement.rotation, {
          x: 0,
          y: 0,
          z: stance.travel,
        }),
      ),
    }
  );
}
