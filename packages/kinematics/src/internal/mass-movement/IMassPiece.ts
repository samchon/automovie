import type { ILevelPolynomials } from "./ILevelPolynomials";

/**
 * The law of a mass over one piece of time, with everything from outside put into it.
 *
 * Along each level direction it is `arm x'' = carry x - press e + aside`, `e` the place
 * where the whole load presses, told from where the contacts have moved. All members are
 * polynomials from the lowest order up.
 */
export interface IMassPiece {
  /** Index of the phase in its group. */
  readonly phase: number;

  /** Seconds. */
  readonly begin: number;
  readonly length: number;

  /** Whether contacts bear the mass. In a flight `carry` and `press` are 0. */
  readonly bears: boolean;

  /** Kilograms. */
  readonly mass: number;

  /** Height of the centre, metres. */
  readonly height: readonly number[];

  /** Height of the plane of the contacts, metres. */
  readonly plane: readonly number[];

  /** Mean shift of the contacts since the begin of the phase, metres. */
  readonly drift: ILevelPolynomials;

  /** Newtons for each metre of `x`. */
  readonly carry: readonly number[];

  /** Upward force of all contacts, newtons. */
  readonly press: readonly number[];

  /** Mass times the height above the plane, kilogram metres. Kilograms in a flight. */
  readonly arm: readonly number[];

  /** Newton metres over contacts, newtons in a flight. */
  readonly aside: Pick<ILevelPolynomials, "x" | "z">;

  /** All forces from outside, newtons. */
  readonly outer: ILevelPolynomials;

  /** Acceleration of the base, metres per second squared. */
  readonly base: Pick<ILevelPolynomials, "x" | "z">;
}
