import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";


/**
 * Measure the minimum distance over all segments.
 *
 * Optional `deltas` are the same subtractions prepared once.
 */
export function solidMeshLoopDistance(
  loop: Pick<IAutoMovieSolidMesh.ILoop, "chart">,
  u: number,
  v: number,
  E: number,
  F: number,
  G: number,
  period: number | undefined,
  deltas?: Float64Array,
): number {
  const chart: readonly [number, number][] = loop.chart;
  const n: number = chart.length;
  let least2: number = Infinity;
  if (period === undefined) {
    for (let k: number = 0; k < n; k++) {
      const a: [number, number] = chart[k]!;
      const au: number = a[0];
      const av: number = a[1];
      let dx: number;
      let dy: number;
      if (deltas === undefined) {
        const raw: [number, number] = chart[k + 1 < n ? k + 1 : 0]!;
        dx = raw[0] - au;
        dy = raw[1] - av;
      } else {
        const k2: number = k << 1;
        dx = deltas[k2]!;
        dy = deltas[k2 + 1]!;
      }
      const px: number = u - au;
      const py: number = v - av;
      const dd: number = E * dx * dx + 2 * F * dx * dy + G * dy * dy;
      const pd: number = E * px * dx + F * (px * dy + py * dx) + G * py * dy;
      let t: number = 0;
      if (dd > 0) {
        const q: number = pd / dd;
        t = q <= 0 ? 0 : q >= 1 ? 1 : q;
      }
      const x: number = px - t * dx;
      const y: number = py - t * dy;
      const d2: number = E * x * x + 2 * F * x * y + G * y * y;
      const clamped: number = d2 > 0 ? d2 : 0;
      if (clamped < least2) least2 = clamped;
    }
  } else {
    for (let k: number = 0; k < n; k++) {
      const a: [number, number] = chart[k]!;
      const au: number = a[0];
      const av: number = a[1];
      let dx: number;
      let dy: number;
      if (deltas === undefined) {
        const raw: [number, number] = chart[k + 1 < n ? k + 1 : 0]!;
        const bv: number =
          raw[1] + period * Math.round((av - raw[1]) / period);
        dx = raw[0] - au;
        dy = bv - av;
      } else {
        const k2: number = k << 1;
        dx = deltas[k2]!;
        dy = deltas[k2 + 1]!;
      }
      const w: number = v + period * Math.round((av - v) / period);
      const px: number = u - au;
      const py: number = w - av;
      const dd: number = E * dx * dx + 2 * F * dx * dy + G * dy * dy;
      const pd: number = E * px * dx + F * (px * dy + py * dx) + G * py * dy;
      let t: number = 0;
      if (dd > 0) {
        const q: number = pd / dd;
        t = q <= 0 ? 0 : q >= 1 ? 1 : q;
      }
      const x: number = px - t * dx;
      const y: number = py - t * dy;
      const d2: number = E * x * x + 2 * F * x * y + G * y * y;
      const clamped: number = d2 > 0 ? d2 : 0;
      if (clamped < least2) least2 = clamped;
    }
  }
  return least2 === Infinity ? Infinity : Math.sqrt(least2);
}
