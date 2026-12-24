/** What a clinical angle reads while the body rests: `clinical = sign * turn + neutral`. */
export interface IHumanRestAngle {
  /** Whether the clinical angle rises with the turn about its axis or falls. */
  sign: 1 | -1;

  /** The clinical angle at rest, degrees. */
  neutral: number;
}
