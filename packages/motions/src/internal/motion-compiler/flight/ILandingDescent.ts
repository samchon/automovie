/** How a body arrives on its feet. */
export interface ILandingDescent {
  /** Its height at the touchdown above the one it rests at, metres. */
  readonly offset: number;

  /** Its vertical velocity there, metres per second, positive up. */
  readonly velocity: number;

  /** The farthest it may sink under its rest, metres. */
  readonly travel: number;

  /** The seconds it has to settle in. */
  readonly seconds: number;
}
