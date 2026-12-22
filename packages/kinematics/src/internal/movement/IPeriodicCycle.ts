import type { IAutoMovieMotionCycle as Cycle } from "@automovie/interface";

/** An admitted cycle of one cadence, as plain data. `readPeriodicCycle` reads it. */
export interface IPeriodicCycle {
  readonly name: string;
  readonly start: number;
  readonly end: number;

  /** Turns per second. */
  readonly frequency: number;

  /** Turns at the start. */
  readonly offset: number;
  readonly feet: readonly Cycle.IFootfall[];
}
