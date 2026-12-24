/**
 * Write letters with their marks, and the parts of a Korean syllable, as the one
 * code point that Unicode has for them, since a font maps that one. All else
 * stays, as composing a whole text would also replace compatibility ideographs.
 *
 * @reference Unicode Standard Annex #15, normalization form C.
 */
export function composeMarks(text: string): string {
  return text.replace(
    /\P{M}\p{M}+|[\u1100-\u11FF]+/gu,
    (cluster: string): string => cluster.normalize("NFC"),
  );
}
