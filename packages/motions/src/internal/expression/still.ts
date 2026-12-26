import type { IShown } from "./IShown";

/** The same channels and joints at zero. */
export function still(shown: Readonly<Record<string, unknown>>): IShown {
  return Object.fromEntries(Object.keys(shown).map((key) => [key, 0]));
}
