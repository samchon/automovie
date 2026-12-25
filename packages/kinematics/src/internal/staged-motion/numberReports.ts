import type { INumberReports } from "./INumberReports";
import type { ReportDamage } from "./ReportDamage";
import { pointsAt } from "./pointsAt";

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
