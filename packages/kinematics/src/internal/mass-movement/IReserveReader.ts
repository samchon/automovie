import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMovementPart } from "../least-work/IMovementPart";
import type { ReserveOrigin } from "./ReserveOrigin";
import type { limitsOfLoad } from "./limitsOfLoad";

/** Tells at any second of a phase how far bodies are from tipping over their contacts. */
export interface IReserveReader {
  /** The parts of the phase in which everything that it reads is smooth, rising and without a gap. */
  readonly parts: readonly IMovementPart[];

  /**
   * Metres by which the common mass may be moved square to its weight, negative by what is
   * missing, and minus infinity where no place would help.
   *
   * @param exact When `false`, any nonnegative return value suffices whenever the load is borne;
   *   negative violations are still computed exactly. Defaults to `true`.
   */
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
    exact?: boolean,
  ) => IAutoMovieStagingResult<number> & { readonly origin?: ReserveOrigin };

  /**
   * Prove that the reserve misses at no second of an interval inside one of the parts by more than the readings allow.
   *
   * It answers `false` where the bound does not tell, which is no proof of the opposite, and `null` where no shorter
   * interval inside would tell either. Absent, no interval has a proof.
   */
  readonly within?: (interval: IAutoMovieMotionInterval) => boolean | null;

  /** Name what the contacts would have to give at a second at which no place would help, as {@link limitsOfLoad} does. */
  readonly limits: (
    second: number,
    side: AutoMovieCompilerSide,
    named: Pick<IAutoMovieStagingOpponentLimit, "body" | "part">,
  ) => readonly IAutoMovieStagingOpponentLimit[];
}
