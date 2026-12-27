import type {
  IAutoMovieQuantity,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPoseRow } from "./IPoseRow";

/** A miss that no pose within the ranges can avoid. */
export interface IProvenMiss {
  /** Number of the statement. */
  readonly statement: number;

  /** The exact rows covered by this single lower bound. */
  readonly rows: readonly IPoseRow[];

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
