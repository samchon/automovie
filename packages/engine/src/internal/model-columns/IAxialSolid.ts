/**
 * A solid a primitive certainly holds, as half-extents about a centre on its
 * own vertical axis.
 */
export interface IAxialSolid {
  /** Horizontal reach along the part's x axis. */
  across: number;

  /** Horizontal reach along the part's z axis. */
  deep: number;

  /** Height of the centre above the part's origin. */
  centre: number;

  /** Half the height. */
  half: number;
}
