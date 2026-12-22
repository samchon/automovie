/** A wagon's places beyond its bands, the type of `AutoMovieArchetypeCart.WAGON`. */
export interface ICartWagon {
  /**
   * The tongue's front end above the ground at rest, metres: it is "to hang
   * within 2 feet of the ground" (p. 1).
   */
  drop: number;

  /**
   * The body's floor's authored height above the hind axle, metres: it rests on
   * the hind bolster, 3.5 in deep (p. 2), over the axle-tree.
   */
  bed: number;

  /**
   * The front axle's authored lock to either side, degrees.
   */
  lock: number;
}
