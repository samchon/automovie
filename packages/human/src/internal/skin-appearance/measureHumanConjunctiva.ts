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
  const sum: [number, number, number] = [0, 0, 0];
  let count: number = 0;
  for (let y: number = 0; y < size; ++y)
    for (let x: number = 0; x < size; ++x) {
      const [aside, up]: [number, number] = [
        x + 0.5 - size / 2,
        y + 0.5 - size / 2,
      ];
      const r: number = scale * Math.sqrt(aside * aside + up * up);
      if (r < 0.9 * equator || r > equator) continue;
      ++count;
      for (let c: number = 0; c < 3; ++c)
        sum[c]! += tint[3 * (size * y +
        x) +
        c]!;
    }
  return count === 0
    ? [1, 1, 1]
    : [sum[0] / count, sum[1] / count, sum[2] / count];
}
