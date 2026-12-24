import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

/** The place and the attitude of a frame whose scale is 1. */
export function rigidFrame(
  frame: Pick<IAutoMovieTransform, "translation" | "rotation">,
): IAutoMovieRigidTransform {
  return { position: frame.translation, rotation: frame.rotation };
}
