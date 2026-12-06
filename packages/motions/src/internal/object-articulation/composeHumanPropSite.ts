import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A prop site's world frame: its local translation and turn composed on the
 * prop's displayed frame.
 *
 * @param world The prop's displayed world frame.
 * @param translation The site's position in the prop's frame.
 * @param turn The site's rotation in the prop's frame.
 * @returns The site's world frame.
 */
export function composeHumanPropSite(
  world: IAutoMovieRigidTransform,
  translation: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieEngineVector3.add(
      world.position,
      AutoMovieEngineQuaternion.rotateVector(world.rotation, translation),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(world.rotation, turn),
    ),
  };
}
