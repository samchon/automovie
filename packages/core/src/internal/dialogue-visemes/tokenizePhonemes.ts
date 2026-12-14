import { IPA_VISEMES } from "./IPA_VISEMES";
import { LONGEST_IPA_PHONEME } from "./LONGEST_IPA_PHONEME";
import { UNTIMED_PHONEME_MARKS } from "./UNTIMED_PHONEME_MARKS";

/*
 * Split one chunk's IPA string into table symbols, longest match first; refuse
 * a symbol outside the table.
 */
export function tokenizePhonemes(phonemes: string, chunk: number): string[] {
  const points: string[] = Array.from(phonemes.normalize("NFC"));
  const output: string[] = [];
  for (let at: number = 0; at < points.length; ) {
    const point: string = points[at]!;
    if (/\s/u.test(point) || UNTIMED_PHONEME_MARKS.has(point)) {
      ++at;
      continue;
    }
    let matched: number = 0;
    for (
      let length: number = Math.min(LONGEST_IPA_PHONEME, points.length - at);
      length > 0;
      --length
    )
      if (
        Object.prototype.hasOwnProperty.call(
          IPA_VISEMES,
          points.slice(at, at + length).join(""),
        )
      ) {
        matched = length;
        break;
      }
    if (matched === 0)
      throw new Error(
        `Phoneme chunk ${chunk} contains "${point}" (U+${point.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}), which has no viseme in the IPA table.`,
      );
    output.push(points.slice(at, at + matched).join(""));
    at += matched;
  }
  return output;
}
