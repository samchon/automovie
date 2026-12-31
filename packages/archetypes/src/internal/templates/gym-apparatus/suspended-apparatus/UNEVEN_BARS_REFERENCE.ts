/**
 * Sizes of the uneven bars that hold until the author states others, metres.
 *
 * The norm asks for posts at least 2 m apart and gives the anchors' places and
 * the greatest cable. The other sizes are estimated.
 *
 * @reference [FIG Apparatus Norms](https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms.pdf#page=61):
 *   WAG 2 §1.2, §2.1.3 and §2.3, cables of at most 1 cm, sockets at least
 *   200 cm apart, floor anchors 550 by 400 cm apart.
 */
export const UNEVEN_BARS_REFERENCE = {
  between: 2.12,
  post: 0.07,
  foot: 0.07,
  footWidth: 0.14,
  overhang: 0.275,
  guySpan: 5.5,
  guyDepth: 4,
  guyDiameter: 0.01,
} as const;
