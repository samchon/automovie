import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Assemble a transform from existing translation, rotation and optional scale
 * records.
 *
 * The supplied records are retained by reference. An omitted scale creates a
 * fresh vector of ones.
 */
export function of(
  translation: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  scale: IAutoMovieVector3 = { x: 1, y: 1, z: 1 },
): IAutoMovieTransform {
  return { translation, rotation, scale };
}
