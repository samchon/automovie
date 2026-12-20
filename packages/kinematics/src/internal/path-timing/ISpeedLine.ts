/** Bound on the next squared speed as an affine function of the current one. */
export interface ISpeedLine {
  readonly slope: number;
  readonly offset: number;
}
