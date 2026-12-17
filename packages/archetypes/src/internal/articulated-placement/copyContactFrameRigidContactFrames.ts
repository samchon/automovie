import type { IAutoMovieTransform } from "@automovie/interface";

/** Return independent translation, rotation and scale records for a contact. */
export function copyContactFrameRigidContactFrames(
  frame: IAutoMovieTransform,
): IAutoMovieTransform {
  return {
    translation: { ...frame.translation },
    rotation: { ...frame.rotation },
    scale: { ...frame.scale },
  };
}
