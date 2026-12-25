import { RIGHT_TO_LEFT } from "./RIGHT_TO_LEFT";

/**
 * The direction a paragraph runs in: that of its first letter, or left to right
 * without one.
 *
 * @reference Unicode Standard Annex #9, rules P2 and P3. Letters inside an
 *   isolate do not count.
 */
export function readTextDirection(paragraph: string): "ltr" | "rtl" {
  let isolated: number = 0;
  for (const character of paragraph) {
    if (/[\u2066-\u2068]/u.test(character)) ++isolated;
    else if (character === "\u2069") isolated = Math.max(0, isolated - 1);
    else if (isolated > 0) continue;
    else if (
      character === "\u200F" ||
      character === "\u061C" ||
      RIGHT_TO_LEFT.test(character)
    )
      return "rtl";
    else if (character === "\u200E" || /\p{L}/u.test(character)) return "ltr";
  }
  return "ltr";
}
