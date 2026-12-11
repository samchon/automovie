/**
 * The resting tongue's dorsum at the midline, as VocalTractLab draws it.
 *
 * VocalTractLab's tongue (`VocalTract::calcTongue`) runs over the tongue
 * body's ellipse, then a quadratic Bézier blade from the ellipse's tangent
 * through one control point to the tip circle's tangent, then the tip circle
 * to its front. Places along are shares of the tongue's length from its root;
 * places up are shares of its floor-to-dorsum height over its floor. The tip
 * circle's front is the tongue law's tip point (`IHumanMouthTongueLaw.tip`)
 * at the length's end, and its radius is a share of the length, so it stays
 * a circle on any tongue.
 */
export interface IHumanMouthTongueOutline {
  /** The tongue body's ellipse: centre along, centre up, radius along, radius up. */
  readonly body: readonly [number, number, number, number];

  /** The blade's Bézier control point: along, up. */
  readonly blade: readonly [number, number];

  /** The tip circle's radius, a share of the length. */
  readonly tip: number;
}
