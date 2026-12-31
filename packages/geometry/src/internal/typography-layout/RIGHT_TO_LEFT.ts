/**
 * A letter of a writing that runs from right to left.
 *
 * Every letter in the ranges that Unicode reserves for such writings runs so,
 * including those of scripts that a host does not know by name yet.
 *
 * @reference Unicode Standard Annex #9, and the default values of `Bidi_Class`
 *   in `DerivedBidiClass.txt`.
 */
export const RIGHT_TO_LEFT: RegExp =
  /(?=\p{L})[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]/u;
