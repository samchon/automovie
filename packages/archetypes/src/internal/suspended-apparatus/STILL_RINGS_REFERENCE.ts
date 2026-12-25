/**
 * Sizes of the still rings' frame, cables and straps that hold until the author
 * states others, metres, and
 * how far a ring swings and sways either way, degrees.
 *
 * The norm gives the floor anchors and the greatest floor cable. The other
 * sizes are estimated within what it allows.
 *
 * @reference [FIG Apparatus Norms](https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms.pdf#page=32):
 *   MAG 3 §1.5, §2.3 and §2.4, cables of at most 1 cm, supports at least 260 cm
 *   apart on the floor, anchors 550 by 400 cm apart.
 */
export const STILL_RINGS_REFERENCE = {
  strapThickness: 0.006,
  /**
   * An estimate of the wire rope and its sleeve that carry one ring, which the norm does not
   * give. It changes how thick the line above a strap looks.
   */
  cable: 0.012,
  beamLength: 3.24,
  beamHeight: 0.1,
  beamDepth: 0.12,
  post: 0.1,
  footWidth: 0.18,
  footHeight: 0.08,
  footDepth: 2.8,
  brace: 0.042,
  braceReach: 1.3,
  braceHeight: 2.3,
  guySpan: 5.5,
  guyDepth: 4,
  guyDiameter: 0.01,
  swing: 80,
  sway: 80,
} as const;
