import { RIGHT_TO_LEFT } from "./RIGHT_TO_LEFT";
import { composeMarks } from "./composeMarks";

const NON_ASCII: RegExp = /[^\u0000-\u007f]/;
const JOINING_OTHER_SCRIPT: RegExp = /[\p{Script=Mongolian}\p{Script=Phags_Pa}]/u;
const COMBINING_MARK: RegExp = /\p{M}/u;
const DEFAULT_IGNORABLE: RegExp = /\p{Default_Ignorable_Code_Point}/u;

/**
 * Whether a text comes out wrong when each code point draws its own glyph from
 * left to right: it has a letter that runs from right to left, a letter that
 * joins its neighbours, or a mark that Unicode does not compose with its letter.
 */
export function needsShaping(text: string, composed?: string): boolean {
  if (!NON_ASCII.test(text)) return false;
  for (const character of composed ?? composeMarks(text))
    if (
      RIGHT_TO_LEFT.test(character) ||
      JOINING_OTHER_SCRIPT.test(character) ||
      (COMBINING_MARK.test(character) && !DEFAULT_IGNORABLE.test(character))
    )
      return true;
  return false;
}
