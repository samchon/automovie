import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * A unit-scale frame as the rigid offset the worn record takes.
 */
export function rigidCostumeArmour(
  frame: IAutoMovieTransform,
): IAutoMovieRigidTransform {
  return { position: frame.translation, rotation: frame.rotation };
}
