/**
 * Draw the surface where a field crosses a level: one vertex for each cell that the
 * surface passes and one quadrangle for each edge that changes sides.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the surface net of its
 *   hair volume
 *
 * @param field Values of the grid, the first axis fastest. Its outer layers are empty.
 * @param size Values along each axis.
 * @param threshold Level that is inside from there on.
 */
export function netHumanHairCore(
  field: Float32Array, [w, h, d]: readonly [number, number, number], threshold: number,
): {
  /** Vertices in cells of the grid, three numbers each. */
  readonly points: Float64Array;

  /** Index of the greatest value beside each vertex. */
  readonly cells: readonly number[];

  /** Greatest value beside each vertex. */
  readonly peaks: readonly number[];

  /** Triangles that face out. */
  readonly indices: readonly number[];
} {
  const pitch: readonly number[] = [1, w, w * h];
  const corners: number[] = Array.from({ length: 8 }, (
    _: unknown,
    i: number,
  ): number =>
    (i & 1) + ((i >> 1) & 1) * w + (i >> 2) * w * h);
  const edges: (readonly [number, number, number])[] = [];
  for (let i: number = 0; i < 8; ++i)
    for (let axis: number = 0; axis < 3; ++axis)
      if ((i &
      (1 <<
      axis)) === 0)
      edges.push([i, i | (1 << axis), axis]);
  const names: Uint32Array = new Uint32Array(field.length);
  const points: number[] = [];
  const cells: number[] = [];
  const peaks: number[] = [];
  const indices: number[] = [];
  for (let z: number = 1; z < d - 1; ++z)
    for (let y: number = 1; y < h - 1; ++y)
      for (let x: number = 1; x < w - 1; ++x) {
        const at: number = x + w * (y + h * z);
        const inside: boolean = field[at]! >= threshold;
        let mask: number = 0;
        for (let i: number = 0; i < 8; ++i)
          if (
          field[at +
          corners[i]!]! >=
          threshold
        )
          mask |= 1 << i;
        if (mask === 0 || mask === 255) continue;
        const sum: number[] = [0, 0, 0];
        let crossed: number = 0;
        let peak: number = 0;
        let fullest: number = at;
        for (const [a, b, axis] of edges) {
          if ((((mask >> a) ^ (mask >> b)) & 1) === 0) continue;
          const low: number = field[at + corners[a]!]!;
          const high: number = field[at + corners[b]!]!;
          const t: number = Math.max(
            0.01,
            Math.min(0.99, (threshold - low) / (high - low)),
          );
          for (let k: number = 0; k < 3; ++k)
            sum[k]! += ((a >>
            k) &
            1) + (k === axis ? t : 0);
          if (Math.max(low, high) > peak) {
            peak = Math.max(low, high);
            fullest = at + corners[high > low ? b : a]!;
          }
          ++crossed;
        }
        const name: number = cells.length;
        names[at] = name;
        const place: number[] = sum.map(
          (value: number): number => value / crossed,
        );
        points.push(x + place[0]!, y + place[1]!, z + place[2]!);
        cells.push(fullest);
        peaks.push(peak);
        for (let axis: number = 0; axis < 3; ++axis) {
          if (inside === field[at + pitch[axis]!]! >= threshold) continue;
          const p: number = pitch[(axis + 1) % 3]!;
          const q: number = pitch[(axis + 2) % 3]!;
          const [l, f, g]: number[] = [
            names[at - p]!,
            names[at - p - q]!,
            names[at - q]!,
          ];
          if (inside) indices.push(name, l!, f!, name, f!, g!);
          else indices.push(name, g!, f!, name, f!, l!);
        }
      }
  return { points: Float64Array.from(points), cells, peaks, indices };
}
