/** A wagon's places beyond its bands, the type of `AutoMovieArchetypeCart.WAGON`. */
export interface ICartWagon {
  /**
   * The tongue's front end above the ground at rest, metres: it is "to hang
   * within 2 feet of the ground" (p. 1).
   */
  drop: number;

  /**
   * The body's floor above the hind axle, metres, an estimate: it rests on
   * the hind bolster, 3.5 in deep (p. 2), over the axle-tree, whose depth the
   * specification does not give here.
   */
  bed: number;

  /**
   * The front axle's lock to either side, degrees, an estimate: the
   * specification gives iron plates for the front wheels to strike in turning
   * (pp. 9-16) but no angle.
   */
  lock: number;
}
