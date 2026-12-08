import "@automovie/engine";

import { KEYBOARD_CONSTRUCTION_BLACK } from "./KEYBOARD_CONSTRUCTION_BLACK";

/**
 * Whether a key of the 88, numbered from 1 at the bottom A, is black.
 *
 * @param key The key's number, 1 to 88.
 * @returns True for a black key.
 */
export function blackKeyboardConstruction(key: number): boolean {
  return KEYBOARD_CONSTRUCTION_BLACK.has((key - 1 + 9) % 12);
}
