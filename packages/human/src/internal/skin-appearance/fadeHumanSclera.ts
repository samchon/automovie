/**
 * Fade the tissue over the white of an eye into the wall behind the lids.
 *
 * The conjunctiva leaves the globe near its equator and goes on over the wall without an
 * edge. The wall has one colour, so vessels that ran up to the end of the globe would
 * draw that end.
 *
 * @param tint Linear factors of `tintHumanSclera`.
 * @param size Its image edge, pixels.
 * @param scale Iris radii per pixel.
 * @param equator Radius of the globe, iris radii.
 * @param wall Factors of the wall (`measureHumanConjunctiva`).
 * @param inPlace Whether this is the last use of a private tissue buffer.
 * @returns Faded factors, copied unless the caller releases the original.
 */
export function fadeHumanSclera(
  tint: Float32Array, size: number, scale: number, equator: number, wall: readonly number[],
  inPlace: boolean = false,
): Float32Array {
  const out: Float32Array = inPlace ? tint : Float32Array.from(tint);
  const from: number = FROM * equator;
  const invSpan: number = 1 / (equator - from);
  const half: number = size / 2;
  const fromPx: number = from / scale;
  const fromD2: number = fromPx * fromPx * (1 - 1e-12);
  const eqPx: number = equator / scale;
  const eqD2: number = eqPx * eqPx * (1 + 1e-12);
  const w0: number = wall[0]!;
  const w1: number = wall[1]!;
  const w2: number = wall[2]!;
  for (let y: number = 0, i: number = 0; y < size; ++y) {
    const up: number = y + 0.5 - half;
    const up2: number = up * up;
    for (let x: number = 0; x < size; ++x, i += 3) {
      const aside: number = x + 0.5 - half;
      const d2: number = aside * aside + up2;
      if (d2 <= fromD2) continue;
      if (d2 >= eqD2) {
        out[i] = w0;
        out[i + 1] = w1;
        out[i + 2] = w2;
        continue;
      }
      const r: number = scale * Math.sqrt(d2);
      if (r <= from) continue;
      if (r >= equator) {
        out[i] = w0;
        out[i + 1] = w1;
        out[i + 2] = w2;
        continue;
      }
      const t: number = (r - from) * invSpan;
      const share: number = t * t * (3 - 2 * t);
      const t0: number = tint[i]!;
      const t1: number = tint[i + 1]!;
      const t2: number = tint[i + 2]!;
      out[i] = t0 + (w0 - t0) * share;
      out[i + 1] = t1 + (w1 - t1) * share;
      out[i + 2] = t2 + (w2 - t2) * share;
    }
  }
  return out;
}

/** ESTIMATE: share of the globe's radius at which the vessels begin to fade, 60 degrees from the gaze. */
const FROM: number = 0.87;
