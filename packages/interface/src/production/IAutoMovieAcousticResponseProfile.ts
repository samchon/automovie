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
  | IAutoMovieAcousticResponseProfile.IDerivedRoomAnalysis
  | IAutoMovieAcousticResponseProfile.IAdoptedResponse;

/** Named shapes of `IAutoMovieAcousticResponseProfile`. */
export namespace IAutoMovieAcousticResponseProfile {
  /**
   * The `kind: "derived-room-analysis"` variant of
   * `IAutoMovieAcousticResponseProfile`.
   */
  export interface IDerivedRoomAnalysis {
    /** Use the shared bounded room analysis. */
    kind: "derived-room-analysis";

    /** Stable profile identity within the production. */
    id: string;

    /** Closed calculation tier shared with architectural analysis. */
    solver: "sabine-broadband-v1";
  }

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

  /**
   * The `kind: "adopted-response"` variant of
   * `IAutoMovieAcousticResponseProfile`.
   */
  export interface IAdoptedResponse {
    /** Use a response artifact the production adopted. */
    kind: "adopted-response";

    /** Stable profile identity within the production. */
    id: string;

    /** Manifest-owned response asset path. */
    asset: string;

    /** Digest of the exact adopted bytes. */
    digest: string;

    /** Positive sample rate of an impulse-response asset. */
    sampleRate: number;

    /** Explicit source-room and listener-room mapping identities. */
    roomMappings: Array<IAutoMovieAcousticResponseProfile.IAdoptedResponseRoomMapping>;

    /** Optional provider metadata retained as provenance, never authority. */
    provider?: IAutoMovieAcousticResponseProfile.IAdoptedResponseProvider;
  }
}
