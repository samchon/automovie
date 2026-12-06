/** A beer tower's sizes, metres. */
export interface IBeerTapTower {
  /** The counter to the top of the head. */
  height: number;
  /** The column's diameter. */
  column: number;
  /** The round base's diameter. */
  base: number;
  /** The tee head's depth. */
  head: number;
  /** The faucets' centre spacing on a two-faucet tower. */
  spacing: number;
}
