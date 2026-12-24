import type { ILevelPolynomials } from "./ILevelPolynomials";

/** What acts on a mass from outside over one span, from the lowest order up. */
export interface IMassForces {
  /** All forces, newtons in level axes. */
  readonly all: ILevelPolynomials;

  /** Those that do not act at the centre of mass. */
  readonly away: ILevelPolynomials;

  /**
   * Moments that the contacts have to balance about the level lines through the origin,
   * newton metres: of the forces away from the centre, of the moments, and the change
   * of the inner momentum. Each stands beside the direction in which it moves the place
   * where the load presses.
   */
  readonly about: Pick<ILevelPolynomials, "x" | "z">;
}
