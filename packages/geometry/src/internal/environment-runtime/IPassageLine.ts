/** A line across a leg of a passage, in the axes of the leg: +Z along it, +X to its right. */
export interface IPassageLine {
  /** Metres along the leg at which it meets the left border, at -X. */
  readonly left: number;

  /** Metres along the leg at which it meets the right border. A turn sets it aslant. */
  readonly right: number;

  /** Half of the clear width there, metres. */
  readonly half: number;

  /** Height above the first end of the passage, metres. */
  readonly y: number;
}
