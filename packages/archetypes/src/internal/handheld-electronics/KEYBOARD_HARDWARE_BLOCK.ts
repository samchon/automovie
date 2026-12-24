import { KEYBOARD_HARDWARE_ROWS } from "./KEYBOARD_HARDWARE_ROWS";

/** The size of the main key block in pitches, as its rows fill it. */
export const KEYBOARD_HARDWARE_BLOCK: Readonly<Record<"width" | "depth", number>> = {
  width: Math.max(
    ...KEYBOARD_HARDWARE_ROWS.map(({ keys }) =>
      keys.reduce((sum, [, width]) => sum + width, 0),
    ),
  ),
  depth: KEYBOARD_HARDWARE_ROWS.length,
};
