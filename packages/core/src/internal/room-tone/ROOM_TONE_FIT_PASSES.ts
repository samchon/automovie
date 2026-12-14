/**
 * Passes of the octave-energy fit: each pass corrects most of the leakage that
 * remains, and eight leave the bank's octave slopes within hundredths of a dB
 * of the tilt over the tilts a room tone takes.
 */
export const ROOM_TONE_FIT_PASSES: number = 8;
