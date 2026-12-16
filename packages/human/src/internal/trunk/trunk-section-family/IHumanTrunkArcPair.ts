/**
 * The two conics between a sagittal and a lateral tape contact.
 *
 * Each column lists one observation per station. A mirror across the
 * quadrant's diagonal in normalized coordinates exchanges the two arcs.
 */
export interface IHumanTrunkArcPair {
  /** Fraction from the chord midpoint to the contact tangents' intersection. */
  readonly median: readonly number[];

  /** Rational shoulder w/(1+w) adjacent to the sagittal contact. */
  readonly axial: readonly number[];

  /** Shoulder adjacent to the lateral contact or an explicit equal pair. */
  readonly lateral: readonly number[] | "equal";
}
