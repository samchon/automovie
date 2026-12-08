import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

// The only bones a sheet's place reads, by holding side: both eyes, the
// head that turns the walking sight and the holding shoulder.
export const SIGHT: Readonly<
  Record<AutoMovieHumanSide, readonly AutoMovieHumanoidBone[]>
> = {
  left: ["leftEye", "rightEye", "head", "leftUpperArm"],
  right: ["leftEye", "rightEye", "head", "rightUpperArm"],
};
