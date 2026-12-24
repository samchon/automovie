import { KEYBOARD_HARDWARE_ROWS } from "./KEYBOARD_HARDWARE_ROWS";

/**
 * The main key block: the metres between the centres of two neighbouring keys, and the
 * size of the block in such pitches, as its rows fill it.
 *
 * @reference Deskthority wiki, Key pitch,
 *   https://deskthority.net/wiki/Key_pitch: 0.75 in between full-size keys.
 */
export const KEYBOARD_HARDWARE_BLOCK: Readonly<Record<"pitch" | "width" | "depth", number>> = {
  pitch: 0.01905,
  width: Math.max(
    ...KEYBOARD_HARDWARE_ROWS.map(({ keys }) =>
      keys.reduce((sum, [, width]) => sum + width, 0),
    ),
  ),
  depth: KEYBOARD_HARDWARE_ROWS.length,
};
