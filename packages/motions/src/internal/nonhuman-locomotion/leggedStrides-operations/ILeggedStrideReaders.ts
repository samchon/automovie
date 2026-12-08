import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

import type { ILeggedTableSlot } from "../leggedTable-operations/ILeggedTableSlot";

/** A gait's stride clock, departure and footfall row for each lead. */
export interface ILeggedStrideReaders {
  clock: IAutoMovieMotionCycle.IPlannedDistance;
  departure: (slots: readonly ILeggedTableSlot[]) => number;
  rows: Record<
    IAutoMovieMotionLegged.Lead,
    (speed: number) => ILeggedTableSlot[]
  >;
  /** Whether the gait is leaded. */
  leaded: boolean;
  /** The gait's admission of a stride's state. */
  admit: (
    state: IAutoMovieMotionTrajectory.IState,
    cue: number,
  ) => IAutoMovieMotionLeggedFailure | null;
}
