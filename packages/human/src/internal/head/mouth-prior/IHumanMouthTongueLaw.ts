/**
 * The tongue at rest as sections in planes square to its length, read at
 * shares of the length from the back (0) to the tip (1). Levels are shares of
 * the floor-to-dorsum height above the floor. Widths are shares of the half
 * width at the widest section.
 */
export interface IHumanMouthTongueLaw {
  /** Length shares, increasing, strictly inside `(0, 1)`. */
  readonly shares: readonly number[];

  /** Level of the underside at the midline. */
  readonly bottom: readonly number[];

  /** Level where the section is widest. */
  readonly centre: readonly number[];

  /** Level of the dorsum at the midline. */
  readonly top: readonly number[];

  /** Half width at the widest level. */
  readonly width: readonly number[];

  /** Level of the tip's point at the length's end. */
  readonly tip: number;

  /** Floor-to-dorsum height as a share of the length. */
  readonly height: number;
}
