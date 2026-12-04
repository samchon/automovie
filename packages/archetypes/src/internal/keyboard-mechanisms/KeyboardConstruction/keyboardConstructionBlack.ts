import "@automovie/engine";

import { BLACK } from "./BLACK";

/*
 * Whether a key of the 88, numbered from 1 at the bottom A, is black.
 * Parameter key: The key's number, 1 to 88.
 * Returns: True for a black key.
 */
function black(key: number): boolean {
  return BLACK.has((key - 1 + 9) % 12);
}

export { black as keyboardConstructionBlack };
