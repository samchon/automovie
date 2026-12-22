import { prepareVisemes as internalPrepareVisemes } from "../internal/dialogue-visemes/prepareVisemes";

/** The mouth of a spoken line. */
export namespace AutoMovieGeometrySpeechOperations {
  /**
   * Prepare a reader of a line's coarticulated viseme weights at any frame of the
   * line's clock. The weights sum to 1, and the mouth is silent outside the line.
   */
  export const prepareVisemes = internalPrepareVisemes;
}
