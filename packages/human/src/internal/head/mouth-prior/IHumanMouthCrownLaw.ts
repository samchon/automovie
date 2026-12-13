/**
 * One tooth kind's crown, as sections read at shares of its height, each a
 * share of the crown's width or depth.
 */
export interface IHumanMouthCrownLaw {
  /**
   * Height shares of the crown's visible top (`visible`), from where it
   * leaves the gum (0) toward the edge (1), increasing, strictly between
   * them.
   */
  readonly shares: readonly number[];

  /**
   * The visible top's share of the crown's height, from the edge: the row at
   * share `s` stands `1 - visible * (1 - s)` of the height above the neck
   * (`humanToothCrownLawRows`).
   */
  readonly visible: number;

  /**
   * Mesiodistal width at each share, a share of the crown's width. Read only
   * above `contact`; below it the crown narrows on a straight line from its
   * whole width to its cervical width (`humanToothCrownSections`).
   */
  readonly width: readonly number[];

  /**
   * Height share of the proximal contacts, where the crown is widest
   * mesiodistally, strictly between the neck and the last share.
   */
  readonly contact: number;

  /** Labial or buccal reach from the axis, a share of the crown's depth. */
  readonly labial: readonly number[];

  /** Lingual reach from the axis, a share of the crown's depth. */
  readonly lingual: readonly number[];

  /** Conic shoulder of every quarter of a section, `sqrt(2) - 1` an ellipse. */
  readonly shoulder: number;

  /**
   * Labial run of the axis toward the edge per millimetre of height: the
   * crown's inclination, 0 upright.
   */
  readonly lean: number;
}
