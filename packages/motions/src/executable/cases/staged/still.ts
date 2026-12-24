import type { playRows } from "./playRows";

/** The same channels and joints at zero. */
export function still(shown: playRows.IShown): playRows.IShown {
  return Object.fromEntries(Object.keys(shown).map((key) => [key, 0]));
}
