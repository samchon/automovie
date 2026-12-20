import type {
  IAutoMovieJointConstraint,
  IAutoMoviePreparedJointRotationFrame,
} from "@automovie/interface";

/* A canonical frame whose constraint is read without the lazy region. */
export interface IDefaultSwingTwistFrame extends IAutoMoviePreparedJointRotationFrame {
  readonly constraint: IAutoMovieJointConstraint;
}
