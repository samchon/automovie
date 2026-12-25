import { RIGHT_TO_LEFT } from "./RIGHT_TO_LEFT";
import { composeMarks } from "./composeMarks";

/**
 * Whether a text comes out wrong when each code point draws its own glyph from
 * left to right: it has a letter that runs from right to left, a letter that
 * joins its neighbours, or a mark that Unicode does not compose with its letter.
 */
export function needsShaping(text: string): boolean {
  return [...composeMarks(text)].some(
    (character: string): boolean =>
      RIGHT_TO_LEFT.test(character) ||
      /[\p{Script=Mongolian}\p{Script=Phags_Pa}]/u.test(character) ||
      (/\p{M}/u.test(character) &&
        !/\p{Default_Ignorable_Code_Point}/u.test(character)),
  );
}
