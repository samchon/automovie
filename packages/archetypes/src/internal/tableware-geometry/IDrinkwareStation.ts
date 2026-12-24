/**
 * A place on the wall of a vessel: a share of the body's height and how much
 * each of its three radii counts there. The three weights add up to one.
 */
export interface IDrinkwareStation {
  /** Share of the body's height, from its floor. */
  at: number;

  /** Weight of the floor's radius. */
  floor: number;

  /** Weight of the widest radius. */
  widest: number;

  /** Weight of the radius the wall ends with, a rim's or a neck's. */
  end: number;
}
