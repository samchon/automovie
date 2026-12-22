import { powBinary64 } from "../binary64/binary64Operations";

/**
 * How far the jaw opens in a voice 10 dB louder, against conversation.
 *
 * @reference Huber and Chandrasekaran, "Effects of increasing sound pressure
 *   level on lip and jaw movement parameters and consistency in young adults",
 *   JSLHR 49, 2006, table 1: an opening displacement of 6.06 mm against 4.86 mm in
 *   speakers told to aim 10 dB above a comfortable loudness.
 */
const OPENING_PER_TEN_DECIBELS: number = 6.06 / 4.86;

/**
 * Read how far the jaw opens in a voice, against conversation.
 *
 * Every further 10 dB is taken to widen it by the same factor.
 *
 * @param volume The loudness above conversation, in decibels.
 */
export function voiceEffort(volume: number): number {
  return powBinary64(OPENING_PER_TEN_DECIBELS, volume / 10);
}
