import type { IAutoMovieAcousticResponseProfileAdoptedResponse } from "./IAutoMovieAcousticResponseProfileAdoptedResponse";
import type { IAutoMovieAcousticResponseProfileDerivedRoomAnalysis } from "./IAutoMovieAcousticResponseProfileDerivedRoomAnalysis";

/**
 * Production-selected source of room-response data.
 *
 * The choice is either the repository's bounded broadband room analysis or an
 * explicitly adopted external result. No solver, provider, asset, or mapping is
 * selected by the engine. Adopted-response declares an external artifact; the
 * pure engine response derivation reports not-run until its bytes are decoded
 * and mapped by a consumer.
 */
export type IAutoMovieAcousticResponseProfile =
  | IAutoMovieAcousticResponseProfileDerivedRoomAnalysis
  | IAutoMovieAcousticResponseProfileAdoptedResponse;

/** Named shapes of `IAutoMovieAcousticResponseProfile`. */
export namespace IAutoMovieAcousticResponseProfile {
  /**
   * The `roomMappings` of the `kind: "adopted-response"` variant of
   * `IAutoMovieAcousticResponseProfile`.
   */
  export interface IAdoptedResponseRoomMapping {
    /** Source interior-space id. */
    source: string;

    /** Listener interior-space id. */
    listener: string;

    /** Stable response member inside the adopted asset. */
    response: string;
  }

  /**
   * The `provider` of the `kind: "adopted-response"` variant of
   * `IAutoMovieAcousticResponseProfile`.
   */
  export interface IAdoptedResponseProvider {
    /** External provider name retained from the adoption receipt. */
    name: string;

    /** Optional provider model identity. */
    model?: string;

    /** Optional provider model or service revision. */
    version?: string;
  }
}
