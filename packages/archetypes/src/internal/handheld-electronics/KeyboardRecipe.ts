import { KINDS as KEYBOARD_HARDWARE_KINDS } from "./KeyboardHardware";

/*
 * The recipe values AutoMovieArchetypeKeyboard publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/* The original saved kind order. */
const KINDS: typeof KEYBOARD_HARDWARE_KINDS = KEYBOARD_HARDWARE_KINDS;

export const KeyboardRecipe = {
  KINDS,
} as const;
