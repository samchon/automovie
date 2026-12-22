/**
 * One tooth kind's crown as closed sketches square to its axis, each in shares
 * of the crown's width and depth.
 */
export interface IHumanMouthCrownLaw {
  /**
   * Height share of the proximal contacts, where the crown is widest
   * mesiodistally. One sketch lies there.
   */
  readonly contact: number;

  /**
   * Labial run of the axis toward the edge per millimetre of height: the
   * crown's inclination, 0 upright.
   */
  readonly lean: number;

  /** Sketches from the neck, at 0, toward the edge or cusps, at 1. */
  readonly sketches: readonly IHumanMouthCrownLaw.ISketch[];
}

export namespace IHumanMouthCrownLaw {
  export interface ISketch {
    /** Height share, in `[0, 1)`. */
    readonly at: number;

    /**
     * The sketch's distal half: its labial middle, labial corner, side, lingual
     * corner and lingual middle. The mesial half reflects it.
     *
     * Each point is a share of half the width there and a share of the depth,
     * positive toward the lip or cheek. A lingual middle nearer the axis than
     * the lingual corners makes the lingual face hollow.
     */
    readonly outline: readonly [IPoint, IPoint, IPoint, IPoint, IPoint];
  }

  export type IPoint = readonly [side: number, front: number];
}
