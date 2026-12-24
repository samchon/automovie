import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelNumbers } from "./ILevelNumbers";
import { derivePolynomial } from "./derivePolynomial";
import { readLevelNumbers } from "./readLevelNumbers";

/**
 * Give four vectors whose hull contains a vector at every second of a length of time.
 *
 * They are its values at both ends, and those values moved along the rates there by a
 * length `K`. For a cubic these are its Bezier points and `K` is a third of the time. For
 * a straight line with two exponentials the same holds with
 * `K = (sinh a - a) / (cosh a - 1) / w`, `a = w * time`.
 *
 * @reference Pottmann, The geometry of Tchebycheffian splines, Computer Aided Geometric
 *   Design 10, 1993: `1, t, cosh t, sinh t` have a basis of positive functions that sum
 *   to 1. The length `K` was derived here from the rates of that basis at the ends.
 */
export function controlLevelNumbers(
  numbers: ILevelNumbers,
  rate: number,
  length: number,
): readonly Vector[] {
  const angle: number = rate * length;
  const [c, s]: readonly [number, number] = [
    (Math3.exp(angle) + Math3.exp(-angle)) / 2,
    (Math3.exp(angle) - Math3.exp(-angle)) / 2,
  ];
  const reach: number = rate ? (s - angle) / (c - 1) / rate : length / 3;
  const slope = (one: readonly number[]): number[] => [
    ...derivePolynomial(one.slice(0, 4)),
    0,
    rate * one[4]!,
    -rate * one[5]!,
  ];
  const rates: ILevelNumbers = {
    x: slope(numbers.x),
    y: slope(numbers.y),
    z: slope(numbers.z),
  };
  const [from, to]: readonly Vector[] = [0, length].map((at) =>
    readLevelNumbers(numbers, rate, at),
  );
  return [
    from!,
    V.addScaled(from!, readLevelNumbers(rates, rate, 0), reach),
    V.addScaled(to!, readLevelNumbers(rates, rate, length), -reach),
    to!,
  ];
}
