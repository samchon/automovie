/**
 * Speakers of a WAVE channel mask, from bit 0 upwards.
 *
 * @reference Microsoft, WAVEFORMATEXTENSIBLE, `dwChannelMask` and the
 *   `SPEAKER_*` constants of ksmedia.h
 */
export const WAVE_SPEAKERS: readonly string[] = [
  "front-left",
  "front-right",
  "front-center",
  "low-frequency",
  "back-left",
  "back-right",
  "front-left-of-center",
  "front-right-of-center",
  "back-center",
  "side-left",
  "side-right",
  "top-center",
  "top-front-left",
  "top-front-center",
  "top-front-right",
  "top-back-left",
  "top-back-center",
  "top-back-right",
];
