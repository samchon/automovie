import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
  IAutoMovieMotionPerformance as Performance,
} from "@automovie/interface";

import type { IMotionProgram } from "../program/IMotionProgram";

import type { IRig } from "./retainedRigs";
import type { IClockFacts } from "./IClockFacts";

export interface IPerformanceCall {
  readonly facts?: IClockFacts;
  readonly bar?: () => { rig: IRig; joints: readonly IAutoMovieJointPose[] } | undefined;
  readonly entry?: () => IAutoMovieRigidTransform | undefined;
  readonly performer: string;
  readonly index: number;
  readonly ordinal: number;
  readonly action: Context.IData<Performance.IAction>;
  readonly program: IMotionProgram;
}
