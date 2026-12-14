import type {
  AutoMovieClinicalAxis,
  IAutoMovieAngleRange,
  IAutoMovieJointPose,
} from "@automovie/interface";

/** One clinical coordinate of the projected joint. */
export interface ICoordinate {
  axis: AutoMovieClinicalAxis;
  range: IAutoMovieAngleRange | null;
  read: (joint: IAutoMovieJointPose) => number | null;
  toRig: (clinical: number | null) => number | null;
}
