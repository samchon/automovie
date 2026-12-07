import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IPrepareWalkReachHeldTiltResult {
  rotation: IAutoMovieQuaternion;
  hips: Record<AutoMovieHumanSide, IAutoMovieVector3>;
}
