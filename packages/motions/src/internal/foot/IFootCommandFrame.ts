import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The entry support and the evaluator input that reads it when it can move. */
export interface IFootCommandFrame {
  support: IAutoMovieMotionHumanContactWindow.ISupport;
  input?: IAutoMovieMotionHumanPreparedInput;
  at?(t: number): IAutoMovieRigidTransform;
}
