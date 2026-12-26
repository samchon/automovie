import type {
  AutoMovieCompilerSide,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMovementPart } from "../least-work/IMovementPart";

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
  ) => IAutoMovieStagingResult<number>;
}
