import type {
  IAutoMovieQuantity,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

/** A miss that no pose within the ranges can avoid. */
export interface IProvenMiss {
  /** Number of the statement. */
  readonly statement: number;

  /** Names of the directions or values that it is about. */
  readonly parts: readonly (string | null)[];

  /** What is missing at least. */
  readonly remains: IAutoMovieQuantity;

  /** The limits that forbid it. */
  readonly against: readonly IAutoMovieStagingOpponentLimit[];

  /** Why nothing else can exist. */
  readonly reason: string;
}
