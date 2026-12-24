import type { IAutoMovieBodySet, IAutoMovieCoordinateReference } from "@automovie/interface";

/** One digit of a person of the trial, by the names of the rig. */
export interface ITrialDigit {
  /** Its name in the rig. */
  readonly name: string;

  /** Its three segments, from the hand on. */
  readonly links: readonly [IAutoMovieBodySet.IPart, IAutoMovieBodySet.IPart, IAutoMovieBodySet.IPart];

  /** The bend of its three joints, from the hand on. */
  readonly bends: readonly IAutoMovieCoordinateReference[];

  /** Its turn to the side. */
  readonly spread: IAutoMovieCoordinateReference;

  /** Seconds by which it closes later than the first one. */
  readonly later: number;
}
