import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRigidTransform,
  IAutoMovieMotionPerformance as Performance,
} from "@automovie/interface";

import type { IMotionProgram } from "../program/IMotionProgram";

import type { IClockFacts } from "./IClockFacts";

export interface IPerformanceCall {
  readonly facts?: IClockFacts;
  readonly entry?: () => IAutoMovieRigidTransform | undefined;
  readonly performer: string;
  readonly index: number;
  readonly ordinal: number;
  readonly action: Context.IData<Performance.IAction>;
  readonly program: IMotionProgram;
}
