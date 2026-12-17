import type {
  IAutoMovieMotionDefinition,
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionProgramError,
} from "@automovie/interface";

import type { IMotionBlock } from "./IMotionBlock";
import type { IMotionEntityDemand } from "./IMotionEntityDemand";
import type { IMotionHistory } from "./IMotionHistory";
import type { IMotionPoseProjection } from "./IMotionPoseProjection";
import type { IMotionDemand } from "./demand/IMotionDemand";
import type { IFlightMemo } from "./flight/IFlightMemo";
import type { PrepareMovement } from "./movement/PrepareMovement";
import type { MotionTrace } from "./trace/MotionTrace";

/** Isolated evaluation of a single requested binding. */
export interface IMotionRun {
  demand?: IMotionDemand;
  entities?: Map<IMotionPoseProjection, IMotionEntityDemand>;
  flight?: IFlightMemo;

  /** The run's movements, so one that several laws name is prepared once. */
  movements?: PrepareMovement;
  readonly onEvent: ((event: IAutoMovieMotionEmitOutput) => void) | undefined;
  /**
   * Number of observation identities allocated for this run.
   *
   * @minimum 0
   * @multipleOf 1
   */
  identities: number;
  readonly blocks: ReadonlyMap<IAutoMovieMotionDefinition, IMotionBlock>;
  readonly errors: IAutoMovieMotionProgramError[];
  readonly trace: MotionTrace | undefined;
  /**
   * Ordinal of this binding attempt.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly generation: number;
  readonly previous: IMotionHistory;
  readonly next: IMotionHistory;
  accepted: boolean;
}
