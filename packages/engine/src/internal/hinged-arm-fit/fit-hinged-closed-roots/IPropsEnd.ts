import type { IAutoMovieJointAxes, IAutoMovieRestFrame, IAutoMovieJointConstraint, IAutoMovieQuaternion } from "@automovie/interface";

/** The `end` of `IProps`. */
export interface IPropsEnd {
  basis: IAutoMovieJointAxes;
  frame: IAutoMovieRestFrame | undefined;
  constraint: IAutoMovieJointConstraint | null;
  restInverse: IAutoMovieQuaternion;
}
