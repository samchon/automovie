import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuantity,
  IAutoMovieStagingOutcomeUndecided,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IReserveWitness } from "./IReserveWitness";

/** A time in which something that is asked does not hold. */
export interface IFault {
  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** A measured motion second, or null when no second represents the local violation. */
  readonly worst: number | null;

  /** The local evidence that must not be used as a correction time. */
  readonly local?: IAutoMovieStagingOutcomeUndecided.ILocal;

  /** What is missing there, above a greatest value and negative below a least one. */
  readonly remains: IAutoMovieQuantity & { readonly reserve?: IReserveWitness };

  /** The same as a count of tolerances, so that lengths and turns can be compared. */
  readonly weight: number;

  /** The same in each cell of time that it touches. */
  readonly cells: AutoMovieKinematicsBaseChecking.ICells;

  /** By how much every way through the same poses passes the limit. Absent where more time is no answer. */
  readonly certain?: number;
}
