/** Fixed crossing of a palm section and the heel of the thumb. */
export interface IHumanHandBranch {
  /** Polar angles around the palm centre, radians. */
  readonly enter: number;
  readonly leave: number;
  /** Chord endpoints and midpoint across and through the hand, mm. */
  readonly first: readonly [number, number];
  readonly last: readonly [number, number];
  readonly seat: readonly [number, number];
  /** Start and directed sweep of the thumb around the midpoint, radians. */
  readonly fromAngle: number;
  readonly turn: number;
  /** Uniform full-turn samples of the smooth union radius, mm. */
  readonly radii: readonly number[];
}
