/**
 * A boxing glove's form where its author states no other.
 *
 * - `cuffShare`: the cuff's width and height as a share of the fist's.
 * - `thumb`, `thumbLength`: the thumb's thickness as a share of the fist's height
 *   and its length as one of the fist's length, authored.
 * - `swell`: the full section begins this share of the fist's length from the cuff
 *   and ends as far from the knuckles, authored.
 * - `bevel`: how much of half a section's width and height each of its corners is cut
 *   by, authored.
 * - `knuckles`: what the padding leaves of that section at the knuckles, authored.
 *
 * @reference IBA Technical and Competition Rules, 15 April 2026, Appendix 11,
 *   https://www.iba.sport/wp-content/uploads/2026/06/20260415-IBA-Technical-Competition-Rules.pdf:
 *   the figure draws the cuff about three quarters as high as the fist.
 */
export const BOXING_GLOVE_FORM: Readonly<
  Record<"cuffShare" | "thumb" | "thumbLength" | "swell" | "bevel" | "knuckles", number>
> = {
  cuffShare: 0.75,
  thumb: 0.35,
  thumbLength: 0.55,
  swell: 0.3,
  bevel: 0.5,
  knuckles: 0.85,
};
