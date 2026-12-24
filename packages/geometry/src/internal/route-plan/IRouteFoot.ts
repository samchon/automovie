/** What one contact finds on the ground. */
export interface IRouteFoot {
  /** World metres. */
  readonly x: number;
  readonly z: number;
  readonly height: number;
  /** Rise in metres for each metre along world `+X` and `+Z`. */
  readonly slopeX: number;
  readonly slopeZ: number;
  /** Index of the ground, or -1 over a gap. */
  readonly ground: number;
}
