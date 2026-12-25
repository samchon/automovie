import type {
  AutoMovieCompilerSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Place one frame of a motion at a second, as seen from one side, with its angular velocity
 * in world axes, degrees per second. It answers `null` where the frame has no place.
 */
export type FrameTurner = (
  second: number,
  side: AutoMovieCompilerSide,
) => { readonly at: IAutoMovieRigidTransform; readonly angular: IAutoMovieVector3 } | null;
