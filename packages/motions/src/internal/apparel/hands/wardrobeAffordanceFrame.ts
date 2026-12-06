
import type {
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * World or local rigid transform of a declared native model contact.
 */
export function wardrobeAffordanceFrame(
  contact: IAutoMovieAffordance,
): IAutoMovieRigidTransform {
  return {
    position: contact.frame.translation,
    rotation: contact.frame.rotation,
  };
}
