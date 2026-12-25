import type { IRoomToneSettings } from "./IRoomToneSettings";

/**
 * Fixed settings of room-tone generation, `mixProductionRoomTone`.
 *
 * `bandsHz` are the base-two octave band centres of IEC 61260-1, 1 kHz times
 * 2^k for k from -5 to 4, which span the audible range; the slope of a tilt has
 * one section for each below half the sample rate. `crossfadeSeconds` is the
 * length of the equal-power crossfade where two beds meet and of the fade at a
 * bed's free edge, where the beds declare none, and of the crossfade that
 * closes a loop; 100 ms is long against one period of the lowest band, so the
 * change of noise texture is not heard as a click, and short against a scene.
 * `loopSeconds` is the noise that is made before it repeats, several times the
 * one to two seconds over which a listener still hears repeated noise as a
 * pattern. The lengths are design choices of the generator, not measured values.
 */
export const AUTOMOVIE_ROOM_TONE: Readonly<IRoomToneSettings> = {
  bandsHz: [31.25, 62.5, 125, 250, 500, 1000, 2000, 4000, 8000, 16000],
  crossfadeSeconds: 0.1,
  loopSeconds: 10,
};
