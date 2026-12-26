import type { ISweepPlace } from "./ISweepPlace";

/** A sweep that can be read at any share of its spine. */
export interface IPreparedSweep {
  /** Metres of the spine along its chords. */
  readonly length: number;

  /** Whether the spine bends between its points. */
  readonly round: boolean;

  /** Shares from 0 to 1 at which the form may have an edge: points, stations and knots. */
  readonly marks: readonly number[];

  place(at: number): ISweepPlace;
}
