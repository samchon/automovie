import { KEYBOARD_HARDWARE_KINDS } from "./KEYBOARD_HARDWARE_KINDS";

/** The original saved kind order. */
const KINDS: typeof KEYBOARD_HARDWARE_KINDS = KEYBOARD_HARDWARE_KINDS;

/**
 * The recipe values `AutoMovieArchetypeKeyboard` publishes. Its builders read
 * them here, so no builder imports the owner that imports it.
 */
export const KeyboardRecipe = {
  KINDS,
} as const;
