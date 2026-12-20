import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionPerformance as Performance,
} from "@automovie/interface";

import type { IMotionProgram } from "../program/IMotionProgram";

export interface IPerformanceCall {
  readonly performer: string;
  readonly index: number;
  readonly ordinal: number;
  readonly action: Context.IData<Performance.IAction>;
  readonly program: IMotionProgram;
}
