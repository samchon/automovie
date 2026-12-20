import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export interface IStrikeLocator {
  readonly row: Reader.IAction;
  readonly tool?: IAutoMovieMotionHumanCustody.ITool;
  readonly struck?: IAutoMovieMotionFrameTarget;
  readonly taken?: true;
}
