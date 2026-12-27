import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";
import { rootsViewPolynomial } from "./rootsViewPolynomial";

/**
 * Zero candidates of `P(t) + amplitude sin(offset + span t)` inside a closed
 * subinterval of [0, 1], for any degree, angle and turning direction.
 *
 * The derivatives are taken until only the sine is left. Its zeros lie half a
 * turn apart, and each derivative's roots cut the brackets of the one before. A
 * value within the rounding of its evaluation, which grows with the size of the
 * angle, counts as zero at a cut.
 */
export function rootsViewSinPolynomial(
  coefficients: readonly number[],
  offset: number,
  span: number,
  amplitude: number,
  interval: readonly [number, number] = [0, 1],
): IAutoMovieResult<number[], IAutoMovieGeometryError, null> {
  if (
    coefficients.length < 1 ||
    interval[0] < 0 ||
    interval[0] >= interval[1] ||
    interval[1] > 1
  )
    return refuseGeometry("surface", "affine source root needs a polynomial and an increasing subinterval inside [0,1]");
  if (span < 0)
    return rootsViewSinPolynomial(
      coefficients,
      -offset,
      -span,
      -amplitude,
      interval,
    );
  if (amplitude === 0 || span === 0)
    return {
      success: true,
      value: rootsViewPolynomial([
        coefficients[0]! + amplitude * sinBinary64(offset),
        ...coefficients.slice(1),
      ]).filter(
        (root: number): boolean => root > interval[0] && root < interval[1],
      ),
    };
  const magnitude: number = Math.max(
    Math.abs(amplitude),
    ...coefficients.map(Math.abs),
  );
  const polynomial: number[] = coefficients.map(
    (value: number): number => value / magnitude,
  );
  const sine: number = amplitude / magnitude;
  if (
    sine === 0 ||
    polynomial.some(
      (value: number, i: number): boolean =>
        value === 0 && coefficients[i] !== 0,
    )
  )
    return refuseGeometry("surface", "affine source derivative terms cannot share a representable normalized scale");
  while (polynomial.length > 1 && polynomial.at(-1) === 0) polynomial.pop();
  const rows: number[][] = [polynomial];
  const amplitudes: number[] = [sine];
  for (let order: number = 1; order <= polynomial.length; order++) {
    rows.push(
      rows[order - 1]!.slice(1).map(
        (value: number, i: number): number => (i + 1) * value,
      ),
    );
    amplitudes.push(amplitudes[order - 1]! * span);
    if (amplitudes[order] === 0 || overflowsBinary64(amplitudes[order]!))
      return refuseGeometry("surface", "affine source trigonometric derivatives are not finitely representable");
  }
  function value(order: number, t: number): number {
    let result: number = 0;
    const row: readonly number[] = rows[order]!;
    for (let i: number = row.length - 1; i >= 0; i--)
      result = result * t + row[i]!;
    const angle: number = offset + span * t;
    const wave: number = order % 2 === 0
      ? sinBinary64(angle)
      : cosBinary64(angle);
    return result + (order % 4 < 2 ? 1 : -1) * amplitudes[order]! * wave;
  }
  function roots(order: number): number[] {
    if (order === polynomial.length) {
      const angle: number = order % 2 === 0 ? 0 : Math.PI / 2;
      const found: number[] = [];
      for (
        let turn: number = Math.floor(
          (offset + span * interval[0] - angle) / Math.PI,
        );
        ;
        turn++
      ) {
        const root: number = (angle + turn * Math.PI - offset) / span;
        if (root >= interval[1]) return found;
        if (root > interval[0]) found.push(root);
      }
    }
    const cuts: number[] = [interval[0], ...roots(order + 1), interval[1]];
    const tolerance: number =
      Math.max(64, 2 * rows[order]!.length) *
      Number.EPSILON *
      (rows[order]!.reduce(
        (sum: number, coefficient: number): number =>
          sum + Math.abs(coefficient),
        0,
      ) +
        Math.abs(amplitudes[order]!) *
          Math.max(1, (Math.abs(offset) + span) / Math.PI));
    const found: number[] = cuts.filter(
      (t: number): boolean =>
        t > interval[0] &&
        t < interval[1] &&
        Math.abs(value(order, t)) <= tolerance,
    );
    for (let i: number = 0; i + 1 < cuts.length; i++) {
      const lo: number = cuts[i]!;
      const hi: number = cuts[i + 1]!;
      const sign: number = Math.sign(value(order, lo));
      const lastSign: number = Math.sign(value(order, hi));
      if (sign === 0 || lastSign === 0 || sign === lastSign) continue;
      const root: number = bracketedBisection(
        (t: number): boolean => Math.sign(value(order, t)) === sign,
        lo,
        hi,
        (hi - lo) * powBinary64(2, -63.5),
        "middle",
      );
      if (root > interval[0] && root < interval[1]) found.push(root);
    }
    return [...new Set(found)].sort((a: number, b: number): number => a - b);
  }
  return { success: true, value: roots(0) };
}
