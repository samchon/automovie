import type {
  IAutoMovieQuantity,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A miss that no pose within the ranges can avoid. */
export interface IProvenMiss {
  /** Number of the statement. */
  readonly statement: number;

  /** Names of the directions or values that it is about. */
  readonly parts: readonly (string | null)[];

  /** What is missing at least. */
  readonly remains: IAutoMovieQuantity;

  /**
   * The way in the world from the joint that carries the chain to the nearest wanted place, metres.
   * Absent where that place moves along or a value lacks.
   */
  readonly toward?: IAutoMovieVector3;

  /** The limits that forbid it. */
  readonly against: readonly IAutoMovieStagingOpponentLimit[];

  /** Why nothing else can exist. */
  readonly reason: string;
}
