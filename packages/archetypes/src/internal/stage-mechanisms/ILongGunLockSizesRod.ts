/** The sizes of a musket's ramrod and its pipes, metres. */
export interface ILongGunLockSizesRod {
  /** The rod's radius. */
  radius: number;

  /** The rod's line below the barrel's. */
  below: number;

  /** How many pipes hold it. */
  pipes: number;

  /** The front pipe's middle behind the muzzle. */
  pipe: number;

  /** A pipe's half length. */
  ring: number;

  /** A pipe's outside radius. */
  band: number;

  /** The rod's play in its pipes and its channel. */
  play: number;

  /** The fore-stock's middle below the barrel's line, between barrel and rod. */
  drop: number;
}
