import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Place an upright contact with independent translation and scale records. */
export function makeUprightContactFrameRigidContactFrames(
  unitScale: IAutoMovieVector3,
  at: IAutoMovieVector3): IAutoMovieTransform {
  return {
    translation: { ...at },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { ...unitScale },
  };
}
