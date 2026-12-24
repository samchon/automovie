/**
 * Six hairline zones of one head.
 *
 * Lengths are shares of the head's half extents, up, back and to the side.
 */
export interface IHumanHairline {
  /** Height of the midline. */
  readonly front: number;

  /** Rise of the middle over the arch, metres. */
  readonly bell: number;

  /** Fall of the frontal arch toward its corner. */
  readonly corner: number;

  /** Exponent of that fall over the way to the corner. One falls in a straight line. */
  readonly arch: number;

  /** Rise of the recession above the outer brow. */
  readonly recession: number;

  /** Distance of the temporal peak behind the ear's front. */
  readonly peak: number;

  /** Dip of the line at the temporal peak. */
  readonly peakDepth: number;

  /** Breadth of the sideburn. */
  readonly sideburn: number;

  /** Narrowing of the sideburn toward its bottom. */
  readonly sideburnTaper: number;

  /** Lowest point of the sideburn as a share of the ear's height. */
  readonly sideburnEnd: number;

  /** Margin over the ear. */
  readonly overEar: number;

  /** Gap behind the ear. */
  readonly behindEar: number;

  /** Height behind the earlobe. */
  readonly mastoid: number;

  /** Height of the nape's midline. */
  readonly nape: number;

  /** Rise of the nape to its sides. */
  readonly napeTaper: number;
}
