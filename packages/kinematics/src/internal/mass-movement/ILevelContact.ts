import type { IAutoMovieResolvedContact, IAutoMovieStagedCurve } from "@automovie/interface";

/** A contact in level axes, and how its place moves over its phase. */
export interface ILevelContact extends IAutoMovieResolvedContact {
  /** Shift in world axes from its place at the begin of the phase, or `null` at rest. */
  readonly moves: IAutoMovieStagedCurve | null;
}
