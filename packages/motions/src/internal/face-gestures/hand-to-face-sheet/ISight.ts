import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The bones of a sheet's place and the midpoint between the eyes.
 */
export interface ISight {
  bones: IAutoMovieResolvedBones;
  eyes: IAutoMovieVector3;
}
