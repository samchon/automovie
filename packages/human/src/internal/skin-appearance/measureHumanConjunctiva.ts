/**
 * Measure the colour in which the white of an eye passes on to the wall behind the lids.
 *
 * It is the mean over the last tenth of the globe before its equator, where the conjunctiva
 * leaves the globe for the lids.
 *
 * @param tint Linear factors of `tintHumanSclera`.
 * @param size Its image edge, pixels.
 * @param scale Iris radii per pixel.
 * @param equator Radius of the globe, iris radii.
 */
export function measureHumanConjunctiva(
  tint: Float32Array, size: number, scale: number, equator: number,
): [number, number, number] {
  let sum0: number = 0;
  let sum1: number = 0;
  let sum2: number = 0;
  let count: number = 0;
  const half: number = size / 2;
  const minR: number = 0.9 * equator;
  const maxR: number = equator;
  // Conservative squared-pixel bounds skip > 85% of pixels without `Math.sqrt`,
  // while keeping exact `scale * Math.sqrt(d2)` boundary checks near the ring.
  const minPx: number = minR / scale;
  const maxPx: number = maxR / scale;
  const minD2: number = minPx * minPx * (1 - 1e-12);
  const maxD2: number = maxPx * maxPx * (1 + 1e-12);
  for (let y: number = 0; y < size; ++y) {
    const up: number = y + 0.5 - half;
    const up2: number = up * up;
    if (up2 > maxD2) continue;
    const rowBase: number = size * y;
    for (let x: number = 0; x < size; ++x) {
      const aside: number = x + 0.5 - half;
      const d2: number = aside * aside + up2;
      if (d2 < minD2 || d2 > maxD2) continue;
      const r: number = scale * Math.sqrt(d2);
      if (r < minR || r > maxR) continue;
      ++count;
      const o: number = 3 * (rowBase + x);
      sum0 += tint[o]!;
      sum1 += tint[o + 1]!;
      sum2 += tint[o + 2]!;
    }
  }
  return count === 0
    ? [1, 1, 1]
    : [sum0 / count, sum1 / count, sum2 / count];
}
