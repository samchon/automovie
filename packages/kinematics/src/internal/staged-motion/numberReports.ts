import type { ReportDamage } from "./ReportDamage";
import { pointsAt } from "./pointsAt";

/** Tests of single numbers and of lengths in one part of a motion, each told at its own place. */
export interface INumberReports {
  /** A number that names one of `count` members, or none as -1 where that is allowed. */
  readonly point: (path: readonly (string | number)[], value: number, count: number, none?: boolean) => void;

  /** Several such numbers. */
  readonly points: (path: readonly (string | number)[], values: Int32Array, count: number) => void;

  /** A length that must be `count`. */
  readonly equal: (path: readonly (string | number)[], length: number, count: number) => void;

  /** Rows of two numbers each. */
  readonly paired: (path: readonly (string | number)[], rows: Float64Array) => void;
}

/** @param segments Where the part stands in the motion. */
export function numberReports(
  segments: readonly (string | number)[],
  report: ReportDamage,
): INumberReports {
  const point = (
    path: readonly (string | number)[],
    value: number,
    count: number,
    none: boolean = false,
  ): void => {
    if (!(none && value === -1) && !pointsAt(value, count))
      report([...segments, ...path], value, `${none ? "-1 or a" : "A"} whole number from 0 to ${count - 1}`);
  };
  const points = (
    path: readonly (string | number)[],
    values: Int32Array,
    count: number,
  ): void =>
    values.forEach((value, index) => point([...path, index], value, count));
  const equal = (
    path: readonly (string | number)[],
    length: number,
    count: number,
  ): void => {
    if (length !== count)
      report([...segments, ...path], length, `${count} numbers`);
  };

  const paired = (
    path: readonly (string | number)[],
    rows: Float64Array,
  ): void => equal(path, rows.length, 2 * Math.ceil(rows.length / 2));
  return { point, points, equal, paired };
}
