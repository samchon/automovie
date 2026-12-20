import type { IUnitPolynomialRootInterval } from "./IUnitPolynomialRootInterval";

/** A root interval with its count of distinct roots. */
export interface ICountedInterval extends IUnitPolynomialRootInterval {
  readonly count: number;
}
