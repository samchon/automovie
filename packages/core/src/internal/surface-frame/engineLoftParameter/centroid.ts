/**
 * Area centroid `[x, z]` of a simple closed polygon in millimetres.
 *
 * Uses the shoelace decomposition. A twice-area below 1e-9 squared units falls
 * back to the vertex mean.
 */
export function centroid(
  polygon: readonly (readonly [number, number])[],
): [number, number] {
  const n: number = polygon.length;
  let twiceArea: number = 0;
  let cx: number = 0;
  let cz: number = 0;

  for (let i: number = 0; i < n; i++) {
    const a: readonly [number, number] = polygon[i]!;
    const b: readonly [number, number] = polygon[(i + 1) % n]!;
    const cross: number = a[0] * b[1] - b[0] * a[1];

    twiceArea += cross;
    cx += (a[0] + b[0]) * cross;
    cz += (a[1] + b[1]) * cross;
  }

  if (Math.abs(twiceArea) < 1e-9) {
    const mean: [number, number] = [0, 0];
    for (const p of polygon) {
      mean[0] += p[0] / n;
      mean[1] += p[1] / n;
    }
    return mean;
  }
  return [cx / (3 * twiceArea), cz / (3 * twiceArea)];
}
