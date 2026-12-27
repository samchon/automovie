/** How one freedom comes to a target that is passed with a speed. */
export interface IArrival {
  /** Number of the body. */
  readonly body: number;

  /** Its root, or the number of a coordinate. */
  readonly freedom: "root" | number;

  /**
   * Its way since its target before, in metres or degrees. A root has its shift and then its
   * turn, both in the world.
   */
  readonly way: Float64Array;

  /** Seconds that it has for it. */
  readonly seconds: number;

  /** The greatest rate along the way that its movement can end with, or `null` where it may set off later. */
  readonly most: number | null;

  /** The share of its movement at which it has this greatest rate. Absent where a share is stated or nothing bounds the rate. */
  readonly least?: number;

  /** Rate with which it leaves the target before where a pace leads it from key to key, or `null` where it sets off by itself. */
  readonly paced: number | null;

  /** Whether the keys specify one cubic between these endpoints. */
  readonly keyed: boolean;
}
