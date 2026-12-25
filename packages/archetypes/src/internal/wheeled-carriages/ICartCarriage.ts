/** A carriage's estimated places, the type of `AutoMovieArchetypeCart.CARRIAGE`. */
export interface ICartCarriage {
  /**
   * How much shorter the wheels' track is than the overall width, metres: the
   * hubs' projection, since no record gives the track.
   */
  hubs: number;

  /** A door's widest opening, degrees. */
  swing: number;

  /** The front axle's lock to either side, degrees. */
  lock: number;
}
