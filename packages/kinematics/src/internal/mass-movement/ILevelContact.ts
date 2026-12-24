import type { IAutoMovieResolvedContact, IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * A contact in level axes, and how it moves over its phase.
 *
 * In world axes a point `p` of it goes to `turns p + moves`.
 */
export interface ILevelContact extends IAutoMovieResolvedContact {
  /** Shift in world axes from its place at the begin of the phase, or `null` at rest. */
  readonly moves: IAutoMovieStagedCurve | null;

  /** Turn about the origin of the world, or `null` where it does not turn. */
  readonly turns: IAutoMovieStagedCurve | null;
}
