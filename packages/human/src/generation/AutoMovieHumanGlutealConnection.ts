import type {
  IAutoMovieHumanGlutealConnection,
  IAutoMovieResult,
} from "@automovie/interface";

import * as implementation from "../internal/trunk/humanGlutealConnection";

/** A gluteal root/contact derived from its actual composite original parent. */
export namespace AutoMovieHumanGlutealConnection {
  /**
   * Derive the internal root from full local AP chords, keeping the independent
   * apex/footprint.
   */
  export function create(
    input: IAutoMovieHumanGlutealConnection.IInput,
  ): IAutoMovieResult<IAutoMovieHumanGlutealConnection.IConnection> {
    return implementation.create(input);
  }
}
