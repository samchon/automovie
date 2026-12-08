import type {
  IAutoMoviePhysicalSegment,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One trunk segment at one moment.
 *
 * The world's turn into its principal axes, and its centre of mass from the
 * hips' mean in world metres.
 */
export interface IPhysicalStanceHipTrunkMoment {
  segment: IAutoMoviePhysicalSegment;
  turned: IAutoMovieQuaternion;
  arm: IAutoMovieVector3;
}
