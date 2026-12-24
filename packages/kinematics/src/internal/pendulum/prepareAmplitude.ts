import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { IAmplitude } from "./IAmplitude";

/**
 * Prepare Jacobi's amplitude by the arithmetic-geometric mean.
 *
 * @param complement The complementary modulus, above zero and at most one.
 * @reference NIST Digital Library of Mathematical Functions, release 1.2.9, https://dlmf.nist.gov/22.20#ii,
 *   equations 22.20.1, 22.20.3 and 22.20.4.
 */
export function prepareAmplitude(complement: number): IAmplitude {
  const ratios: number[] = [];
  let a: number = 1;
  let b: number = complement;
  let c: number = Math.sqrt((1 - complement) * (1 + complement));
  while (c > Number.EPSILON * a) {
    [a, b, c] = [(a + b) / 2, Math.sqrt(a * b), (a - b) / 2];
    ratios.push(c / a);
  }
  return { scale: a * Math3.pow(2, ratios.length), ratios };
}
