/** What a skin at one pose does not meet of what was asked of it. The surface that comes with it is the best that was reached. */
export interface ISkinMiss {
  /** Share of the load of the fit to the driven shape that is left over, from 0 to 1. It is 0 where the fit has settled. */
  readonly load: number;

  /** Whether a triangle is longer in one direction than the strain allows. Fixed corners that lie too far apart leave no other shape. */
  readonly stretched: boolean;

  /** Whether the bound against triangles that lean or turn over was given up, because the bound of the stretch could not hold beside it. */
  readonly leaned: boolean;

  /**
   * Vertices whose joints press the skin flat, so that no displacement at rest gives them their whole shift. They have the nearest
   * one. A reader of posed positions has none, because it needs no displacement at rest.
   */
  readonly flat: number;
}
