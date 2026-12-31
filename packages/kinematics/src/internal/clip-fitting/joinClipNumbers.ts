import { prepareClipInterpolation } from "./prepareClipInterpolation";

/** The numbers at `at` seconds behind one row on the cubics that lead to the next one. */
export function joinClipNumbers(
  from: Float64Array,
  fromRate: Float64Array,
  to: Float64Array,
  toRate: Float64Array,
  seconds: number,
  at: number,
  selected?: { readonly indices: readonly number[]; readonly values: Float64Array },
  basis?: ReturnType<typeof prepareClipInterpolation>,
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
  if (!count) return out;
  const read = basis ?? prepareClipInterpolation(seconds, at);
  for (let k: number = 0; k < count; ++k) {
    const i = selected?.indices[k] ?? k;
    out[i] = read(from[i]!, fromRate[i]!, to[i]!, toRate[i]!);
  }
  return out;
}
