/**
 * Where one person's body puts the seat field's coordinates, calibration mm.
 */
export interface IHumanSeatReliefFrame {
  /** The crotch's height, level 0. */
  readonly crotch: number;

  /** Cervicale's height, level 1. */
  readonly cervicale: number;

  /** The half breadth at the buttock point, place 1. */
  readonly half: number;

  /** Stature, the field's unit of setback. */
  readonly stature: number;
}
