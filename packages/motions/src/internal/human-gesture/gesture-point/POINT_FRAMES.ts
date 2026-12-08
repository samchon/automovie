import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/**
 * A pointing hand reads its eye and shoulder, without evaluating other limbs.
 */
export const POINT_FRAMES: Readonly<
  Record<AutoMovieHumanSide, readonly AutoMovieHumanoidBone[]>
> = {
  left: ["leftEye", "leftUpperArm"],
  right: ["rightEye", "rightUpperArm"],
};
