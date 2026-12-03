import type { ICartCarriageDoor } from "./ICartCarriageDoor";

/** A carriage's estimated places, the type of `AutoMovieArchetypeCart.CARRIAGE`. */
export interface ICartCarriage {
  /**
   * How much shorter the wheels' track is than the overall width, metres: the
   * hubs' projection, since no record gives the track.
   */
  hubs: number;

  /** The body's floor above the ground, metres. */
  floor: number;

  /** The inside seat above the floor, metres. */
  seat: number;

  /** The driver's box seat above the ground, metres. */
  box: number;

  /** A door's width and height, metres, and its widest opening, degrees. */
  door: Readonly<ICartCarriageDoor>;

  /** The pole from the front axle to its end, metres. */
  pole: number;

  /** The front axle's lock to either side, degrees. */
  lock: number;
}
