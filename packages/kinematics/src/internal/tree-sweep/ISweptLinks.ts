/**
 * Links in the world with the movement that each freedom gives them, in radians.
 *
 * The freedoms are three shifts of the root, three turns of the root in world axes and
 * the coordinates by number.
 */
export interface ISweptLinks {
  /** Place x, y, z and unit quaternion x, y, z, w of each link. */
  readonly frames: Float64Array;

  /** Turning speed of what a freedom carries, three numbers for one unit of its speed. */
  readonly turns: Float64Array;

  /** Velocity of the carried point that lies at the root's origin, likewise. */
  readonly shifts: Float64Array;

  /**
   * Velocity of each link's origin and its turning speed, metres and radians per
   * second in world axes, or `null` when the pose has no speeds.
   */
  readonly velocities: Float64Array | null;

  /** Links that came off. Each stands by itself, and no freedom of the body carries it. */
  readonly parted: ReadonlySet<number>;
}
