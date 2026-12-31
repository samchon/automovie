import {
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { ICubicPassages } from "./ICubicPassages";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";

/**
 * Isolate each local polynomial question once for this source and derivative order.
 *
 * Only the numeric isolation repeats across periods. Resolve the current piece, phase,
 * rise, bound and existence first, and project the answer at each occurrence separately.
 */
export function prepareCubicPassages(
  cubic: (second: number, until?: number) => Float64Array | IMeasureOpen,
  apart: (curve: Float64Array, bound: Float64Array) => Float64Array,
  order: 0 | 1 | 2 = 0,
): NonNullable<IMeasureSource["passes"]> {
  const known: Map<string, ICubicPassages> = new Map();
  const stationary: Map<string, readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[]> = new Map();
  const key = (value: number): string => Object.is(value, -0) ? "-0" : String(value);
  return (start, end, bound, difference) => {
    const curve: Float64Array | IMeasureOpen = cubic(start, end);
    if (!(curve instanceof Float64Array)) return null;
    const seconds: number = end - start;
    // Constant translations of a difference change crossings but leave
    // every stationary point on the same clipped local domain.
    const piece: string = [seconds, ...curve.subarray(order + 1), ...bound.subarray(1)].map(key).join("/");
    const question: string = [piece, key(curve[order]!), key(bound[0]!), key(difference)].join("/");
    const previous: ICubicPassages | undefined = known.get(question);
    if (previous) return previous;
    // A restart, bound conversion or the duration subtraction may overflow.
    if (AutoMovieGeometryMath.overflowsBinary64(seconds) || AutoMovieGeometryMath.overflowsBinary64(difference) ||
      curve.some(AutoMovieGeometryMath.overflowsBinary64) ||
      bound.some(AutoMovieGeometryMath.overflowsBinary64)) return null;
    const coefficients: Float64Array = order === 0 ? apart(curve, bound) : curve;
    // Recover the low part of each subtraction. Only a nonzero remainder
    // requires keeping the two operands separate for exact isolation.
    const split: boolean = order !== 0 || coefficients.some((value, index) => {
      // The difference of two opposite values can overflow.
      if (AutoMovieGeometryMath.overflowsBinary64(value)) return true;
      const a: number = curve[index]!;
      const b: number = bound[index]!;
      const removed: number = a - value;
      return a - (value + removed) + (removed - b) !== 0;
    });
    const terms: Float64Array = split ? curve.slice() : coefficients;
    const other: Float64Array | undefined = split ? bound.slice() : undefined;
    const roots: AutoMovieGeometryExactPolynomialsOperations.ICubicRoots = AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(terms, seconds, difference, 0, 0, other, order);
    const answer: ICubicPassages = {
      type: roots.type,
      roots,
      turns: () => {
        if (answer.type !== "polynomial") return [];
        const kept: readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] | undefined = stationary.get(piece);
        if (kept) return kept;
        const { interior } = AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(terms, seconds, 0, 0, 1, other, order);
        stationary.set(piece, interior);
        return interior;
      },
    };
    known.set(question, answer);
    return answer;
  };
}
