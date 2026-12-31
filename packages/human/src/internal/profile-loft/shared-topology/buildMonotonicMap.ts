/** Interpolate between consecutive landmark anchors. Callers supply ordered grid indices and values. */
export function buildMonotonicMap(
  length: number,
  anchors: readonly (readonly [gridIdx: number, sketchVal: number])[],
): Float64Array {
  const out: Float64Array = new Float64Array(length);
  for (let s: number = 0; s < anchors.length - 1; ++s) {
    const [g0, v0] = anchors[s]!;
    const [g1, v1] = anchors[s + 1]!;
    const span: number = Math.max(1, g1 - g0);
    for (let g: number = g0; g <= g1 && g < length; ++g) {
      out[g] = v0 + ((g - g0) / span) * (v1 - v0);
    }
  }
  return out;
}
