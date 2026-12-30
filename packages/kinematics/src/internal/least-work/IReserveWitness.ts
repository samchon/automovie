import type {
  AutoMovieCompilerSide,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { ReserveOrigin } from "../mass-movement/ReserveOrigin";

/** The sided reading responsible for a support miss, before adjoining runs merge. */
export interface IReserveWitness {
  readonly second: number;
  readonly side: AutoMovieCompilerSide;
  readonly origin?: ReserveOrigin;
  readonly limits?: readonly IAutoMovieStagingOpponentLimit[];
}
