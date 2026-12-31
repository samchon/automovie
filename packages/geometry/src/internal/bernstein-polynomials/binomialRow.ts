import { binomialCoefficient } from "./binomialCoefficient";

/** Generate the two halves together without repeating a Pascal prefix. */
export function binomialRow(degree: number): Float64Array {
  const row: Float64Array = new Float64Array(degree + 1);
  binomialCoefficient(degree, Math.floor(degree / 2), row);
  return row;
}
