import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhases,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export interface IPhaseRequest {
  readonly sequence: Context.IData<IAutoMovieMotionHumanPhases.ISequence<string, string>>;
  readonly parameters: Readonly<Record<string, number>>;
  readonly start: number;
  readonly cues: readonly Reader.ICue[];
  readonly prior: readonly Reader.IAction[];
}
