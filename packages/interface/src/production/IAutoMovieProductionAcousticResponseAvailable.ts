/** A bounded room-path response the mix consumes. */
export interface IAutoMovieProductionAcousticResponseAvailable {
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
