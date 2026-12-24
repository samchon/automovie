import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelNumbers } from "./ILevelNumbers";
import { readPolynomial } from "./readPolynomial";

/** Evaluate the numbers of a vector. */
export function readLevelNumbers(
  { x, y, z }: ILevelNumbers,
  rate: number,
  at: number,
): Vector {
  const grown: number = rate ? Math3.exp(rate * at) : 1;
  const read = (numbers: readonly number[]): number => readPolynomial(numbers.slice(0, 4), at) +
    numbers[4]! * grown +
    numbers[5]! / grown;
  return { x: read(x), y: read(y), z: read(z) };
}
