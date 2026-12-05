import type { IAutoMovieVector3 } from "@automovie/interface";

/** A distal phalanx's capsule in world space. */
export interface ICapsule {
  centre: IAutoMovieVector3;
  axis: IAutoMovieVector3;
  radius: number;
  halfLength: number;
}
