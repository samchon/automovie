/** The numbers at `at` seconds behind one row on the cubics that lead to the next one. */
export function joinClipNumbers(
  from: Float64Array,
  fromRate: Float64Array,
  to: Float64Array,
  toRate: Float64Array,
  seconds: number,
  at: number,
  selected?: { readonly indices: readonly number[]; readonly values: Float64Array },
): Float64Array {
  const count: number = selected?.indices.length ?? from.length;
  const out: Float64Array = selected?.values ?? new Float64Array(count);
  if (seconds === 0) {
    for (let k: number = 0; k < count; ++k) {
      const i = selected?.indices[k] ?? k;
      out[i] = from[i]!;
    }
    return out;
  }
  const u: number = at / seconds;
  const u2: number = u * u;
  const u3: number = u2 * u;
  const h00: number = 2 * u3 - 3 * u2 + 1;
  const h10: number = (u3 - 2 * u2 + u) * seconds;
  const h01: number = -2 * u3 + 3 * u2;
  const h11: number = (u3 - u2) * seconds;
  for (let k: number = 0; k < count; ++k) {
    const i = selected?.indices[k] ?? k;
    out[i] =
      h00 * from[i]! +
      h10 * fromRate[i]! +
      h01 * to[i]! +
      h11 * toRate[i]!;
  }
  return out;
}
