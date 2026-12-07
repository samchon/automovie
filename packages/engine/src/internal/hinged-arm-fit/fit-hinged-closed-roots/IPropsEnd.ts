import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

/** The `end` of `IProps`. */
export interface IPropsEnd {
  basis: IAutoMovieJointAxes;
  frame: IAutoMovieRestFrame | undefined;
  constraint: IAutoMovieJointConstraint | null;
  restInverse: IAutoMovieQuaternion;
}
