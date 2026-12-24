import type { ILevelNumbers } from "./ILevelNumbers";

/** The numbers of a piece that are exact, from one of its seconds on. */
export interface IClosedMass {
  /** The exponent, per second. */
  readonly rate: number;

  /** Of the place of the mass, metres. */
  readonly place: ILevelNumbers;

  /** Of the force of all contacts, newtons. */
  readonly force: ILevelNumbers;
}
