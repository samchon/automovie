import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/** A quantity with a direction, of which each component is a staging number in the unit of its field. */
export interface IAutoMovieStagingVector3 {
  /** Component along `+X`. */
  readonly x: IAutoMovieStagingNumber;

  /** Component along `+Y`. */
  readonly y: IAutoMovieStagingNumber;

  /** Component along `+Z`. */
  readonly z: IAutoMovieStagingNumber;
}
