/**
 * Sizes of the balance beam's ends and stands that hold until the author states
 * others, metres.
 *
 * The norm does not prescribe the base. It bounds the end's padding, the base's
 * width and the supports' width, and these sizes are estimates within its
 * bounds.
 *
 * @reference [FIG Apparatus Norms](https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms.pdf#page=64):
 *   WAG 3 §1.4, §2.2, §2.3 and §2.4, legs at most 125 cm wide that stay under
 *   the beam's length, supports at most 13 cm wide, padding of 15 to 30 mm at
 *   the ends.
 */
export const BALANCE_BEAM_REFERENCE = {
  padding: 0.02,
  stands: 2.8,
  baseWidth: 1.06,
  baseHeight: 0.08,
  baseDepth: 0.2,
  postWidth: 0.12,
  postDepth: 0.14,
  brace: 0.05,
} as const;
