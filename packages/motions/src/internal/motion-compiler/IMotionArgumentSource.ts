import type { IAutoMovieMotionAckermannDriveOutput } from "@automovie/interface";

import type { IMotionScope } from "./IMotionScope";
import type { IMotionTask } from "./IMotionTask";
import type { IMotionObservation } from "./resources/IMotionObservation";
import type { ILeggedSupportGeneration } from "./transport/ILeggedSupportGeneration";

/** A lazy reference to a scalar, movement or projected instant in an ancestor frame. */
export interface IMotionArgumentSource {
  /** Original producer before any forwarding, ordered only after branch selection. */
  readonly scope: IMotionScope;
  readonly slot: number;

  /** Read evidence only when tracing an actually consumed reference. */
  observation?(): IMotionObservation | undefined;

  /** Ordinal of a projected cut, absent for scalar references. */
  readonly cut?: number;

  /** Complete the producer once, if it was not selected already. */
  demand(): IMotionTask;

  /** Read the original completed value after demand, including a refused movement. */
  value(): number | ILeggedSupportGeneration | IAutoMovieMotionAckermannDriveOutput;
}
