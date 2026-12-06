import type { IHumanTypingFinger } from "./IHumanTypingFinger";
import { COLUMNS } from "./human-typing-finger/COLUMNS";

/**
 * The finger that strikes a key.
 * Parameter key: One lower-case character printed on a US QWERTY key, or
 *   " " for the space bar.
 * Returns: The key's finger; undefined for a key the map has not.
 */
export function humanTypingFinger(key: string): IHumanTypingFinger | undefined {
  for (const [side, digit, home, keys] of COLUMNS)
    if (key.length === 1 && keys.includes(key)) return { side, digit, home };
  return undefined;
}
