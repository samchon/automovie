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
  for (const vector of vectors)
    for (let c: number = 0; c < vector.length; ++c) {
      const product: number = vector[c]! * carrier[axis]!;
      const other: number = vector[axis]! * carrier[c]!;
      // Two products that overflow compare equal and prove nothing.
      if (!(Math.abs(product) < Infinity && Math.abs(other) < Infinity)) return null;
      const scale: number = Math.max(Math.abs(product), Math.abs(other));
      if (Math.abs(product - other) > 8 * Number.EPSILON * scale) return null;
    }
  return { carrier, axis };
}
