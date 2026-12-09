/**
 * Paired arm-side and trunk-side blend chord profiles evaluated at uniform
 * circumferential phases around the proximal arm root, mm.
 */
export interface IHumanArmRootChordsResult {
  /** Blend chords on the arm surface, mm. */
  readonly chords: readonly number[];
  /** Blend chords on the host trunk surface, mm. */
  readonly hostChords: readonly number[];
}
