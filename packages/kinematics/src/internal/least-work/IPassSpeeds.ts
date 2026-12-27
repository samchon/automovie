import type { IKeyWay } from "./IKeyWay";

/** Passing speeds for keys together with any straight ways already prepared for their spans. */
export interface IPassSpeeds {
  /** Passing speed at each key, in the unit of `keyWay`. */
  readonly speeds: readonly number[];

  /** Straight way and end slopes for each span when prepared, or `null` when skipped. */
  readonly ways: readonly {
    readonly way: IKeyWay;
    readonly begin: readonly number[];
    readonly end: readonly number[];
  }[] | null;
}
