import { prepareVisemes as internalPrepareVisemes } from "../internal/dialogue-visemes/prepareVisemes";
import { voiceEffort as internalVoiceEffort } from "../internal/dialogue-visemes/voiceEffort";

/** The mouth of a spoken line. */
export namespace AutoMovieGeometrySpeechOperations {
  /**
   * Prepare a reader of a line's coarticulated viseme weights at any frame of the
   * line's clock. The weights sum to 1, and the mouth is silent outside the line.
   */
  export const prepareVisemes = internalPrepareVisemes;

  /**
   * Read how far the jaw opens in a voice some decibels louder than conversation.
   * It is 1 at 0 dB, and every 10 dB multiply it by the same factor.
   */
  export const voiceEffort = internalVoiceEffort;
}
