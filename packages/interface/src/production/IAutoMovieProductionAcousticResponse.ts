/** Bounded room-path result consumed by the production mix. */
export type IAutoMovieProductionAcousticResponse =
  | IAutoMovieProductionAcousticResponse.IAvailable
  | IAutoMovieProductionAcousticResponse.IUnavailable;

export namespace IAutoMovieProductionAcousticResponse {
  /** A bounded room-path response the mix consumes. */
  export interface IAvailable {
    /** A bounded response is available. */
    success: true;

    /** Outdoor direct path, same-room response, or cross-room transmission. */
    path: "outdoor" | "same-room" | "different-room";

    /** Selected production acoustic profile id. */
    profile: string;

    /** Digest of geometry, materials, openings, emitter, and listener input. */
    inputRevision: string;

    /** Same-room reverberation time in seconds, otherwise null. */
    reverberationTimeSeconds: number | null;

    /** Same-room direct-to-diffuse energy ratio, otherwise null. */
    directToDiffuseRatio: number | null;

    /** Different-room linear transmission gain, otherwise null. */
    transmissionGain: number | null;
  }

  /** No response was consumed, with the path class and the reason. */
  export interface IUnavailable {
    /** Response could not be claimed or was not evaluated. */
    success: false;

    /**
     * `unsupported` when the response could not be claimed, `not-run` when it
     * was not evaluated.
     */
    type: "unsupported" | "not-run";

    /** Path classification, or null when room binding itself was unavailable. */
    path: "outdoor" | "same-room" | "different-room" | null;

    /** Non-blank reason no response was consumed. */
    reason: string;
  }
}
