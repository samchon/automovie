import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPhasesPaced,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieMotionPerformance as Performance,
} from "@automovie/interface";

import type { IStanceMeasure } from "../human-support/IStanceMeasure";
import type { IMotionProgram } from "../program/IMotionProgram";

import type { IRig } from "./retainedRigs";
import type { IClockFacts } from "./IClockFacts";

export interface IPerformanceCall {
  readonly facts?: IClockFacts;
  readonly bar?: () => {
    rig: IRig;
    joints: readonly IAutoMovieJointPose[];
    readonly bones?: IAutoMovieResolvedBones;
  } | undefined;
  readonly performerBar?: (performer: string) => {
    rig: IRig;
    joints: readonly IAutoMovieJointPose[];
    readonly bones?: IAutoMovieResolvedBones;
  } | undefined;
  /** The measured body of a performer who stands at rest on a root. */
  readonly stance?: (performer: string, root: IAutoMovieRigidTransform) => IStanceMeasure | undefined;
  readonly entry?: () => IAutoMovieRigidTransform | undefined;
  readonly performerEntry?: (performer: string) => IAutoMovieRigidTransform | undefined;
  readonly performer: string;
  /** The pace of a free movement of this performer that states none. */
  readonly transport?: Context.IData<IAutoMovieMotionHumanPhasesPaced.IPace>;
  readonly index: number;
  readonly ordinal: number;
  readonly action: Context.IData<Performance.IAction>;
  readonly program: IMotionProgram;
}
