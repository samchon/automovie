import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * The vector and its axis that carry a set of parallel vectors, or `null` when two of them
 * do not lie on one line. Each vector is a multiple of the carrier by its value on that axis
 * over the carrier's. Exact multiples of one vector always pass, since equal products round
 * alike. A difference that rounding hides lies within the rounding of a length.
 */
export function collinearPivot(
  vectors: readonly (readonly number[])[],
): { readonly carrier: readonly number[]; readonly axis: number } | null {
  let carrier: readonly number[] | undefined;
  let axis: number = 0;
  let largest: number = 0;
  for (const vector of vectors)
    for (let c: number = 0; c < vector.length; ++c)
      if (Math.abs(vector[c]!) > largest) {
        largest = Math.abs(vector[c]!);
        carrier = vector;
        axis = c;
      }
  if (carrier === undefined) return null;
  let underflow: boolean = false;
  for (const vector of vectors)
    for (let c: number = 0; c < vector.length; ++c) {
      const left: number = vector[c]!;
      const right: number = vector[axis]!;
      const product: number = left * carrier[axis]!;
      const other: number = right * carrier[c]!;
      // Products that overflow compare equal and prove nothing.
      if (
        AutoMovieGeometryMath.overflowsBinary64(product) ||
        AutoMovieGeometryMath.overflowsBinary64(other)
      ) return null;
      if (product !== other) return null;
      if (
        (left !== 0 && carrier[axis] !== 0 && product === 0) ||
        (right !== 0 && carrier[c] !== 0 && other === 0) ||
        tiny(product) || tiny(other)
      ) underflow = true;
    }
  if (!underflow) return { carrier, axis };
  const { exponent } = AutoMovieGeometryMath.decomposeFiniteBinary64(largest);
  const scale: number = AutoMovieGeometryMath.pow(2, -(exponent + 52));
  if (AutoMovieGeometryMath.overflowsBinary64(scale) || scale === 0) return null;
  for (const vector of vectors)
    for (let c: number = 0; c < vector.length; ++c) {
      const scaled: readonly number[] = [
        vector[c]! * scale,
        vector[axis]! * scale,
        carrier[axis]! * scale,
        carrier[c]! * scale,
      ];
      if (
        (vector[c] !== 0 && scaled[0] === 0) ||
        (vector[axis] !== 0 && scaled[1] === 0) ||
        (carrier[axis] !== 0 && scaled[2] === 0) ||
        (carrier[c] !== 0 && scaled[3] === 0) ||
        tiny(scaled[0]!) || tiny(scaled[1]!) || tiny(scaled[2]!) || tiny(scaled[3]!)
      ) return null;
      const product: number = scaled[0]! * scaled[2]!;
      const other: number = scaled[1]! * scaled[3]!;
      if (
        AutoMovieGeometryMath.overflowsBinary64(product) ||
        AutoMovieGeometryMath.overflowsBinary64(other)
      ) return null;
      if (
        (scaled[0] !== 0 && scaled[2] !== 0 && product === 0) ||
        (scaled[1] !== 0 && scaled[3] !== 0 && other === 0) ||
        tiny(product) || tiny(other)
      ) return null;
      if (product !== other) return null;
    }
  return { carrier, axis };
}

/** Smallest positive normal binary64 value, below which relative rounding is not bounded by eps/2. */
const LEAST_NORMAL: number = Number.MIN_VALUE / Number.EPSILON;

/** Whether a nonzero value is subnormal. */
function tiny(value: number): boolean {
  return value !== 0 && Math.abs(value) < LEAST_NORMAL;
}
