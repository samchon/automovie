import type { IAutoMovieSolidCycle } from "@automovie/interface";

/**
 * Read the crossing parity of the ray from `(u, w)` toward lower `u`.
 *
 * Tests a hole's or island's polygon, `w` already on the polygon's branch.
 */
export function solidCycleCrossed(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "chart">,
  u: number,
  w: number,
): boolean {
  const n: number = cycle.chart.length;
  let inside: boolean = false;
  for (let k: number = 0; k < n; k++) {
    const a: [number, number] = cycle.chart[k]!;
    const b: [number, number] = cycle.chart[(k + 1) % n]!;
    if (
      a[1] > w !== b[1] > w &&
      u < a[0] + ((w - a[1]) * (b[0] - a[0])) / (b[1] - a[1])
    )
      inside = !inside;
  }
  return inside;
}
