import type { IRoomToneSettings } from "./IRoomToneSettings";

/**
 * Fixed settings of room-tone generation, `mixProductionRoomTone`.
 *
 * `bandsHz` are the base-two octave band centres of IEC 61260-1, 1 kHz × 2^k
 * for k from −5 to 4, which span the audible range; a bank uses those below
 * half the sample rate. `crossfadeSeconds` is the length of the equal-power
 * crossfade where two beds meet and of the fade at a bed's free edge; 100 ms is
 * long against one period of the lowest band, so the change of noise texture is
 * not heard as a click, and short against a scene. It is a design choice of the
 * generator, not a measured value.
 *
 * @todo A bed declares no crossfade. Once it does, that length is used where
 * two beds meet, and this one only where neither declares any.
 */
export const AUTOMOVIE_ROOM_TONE: Readonly<IRoomToneSettings> = {
  bandsHz: [31.25, 62.5, 125, 250, 500, 1000, 2000, 4000, 8000, 16000],
  crossfadeSeconds: 0.1,
};
