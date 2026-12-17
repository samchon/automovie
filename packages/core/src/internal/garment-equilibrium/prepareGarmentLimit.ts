import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * The spectral ball is the intersection of all support half-spaces
 * v^T F u <= limit, with unit v and u. At a violation the principal
 * singular vectors give a separating plane. Project in the descent
 * metric and retain the corresponding internal loads, including pins.
 * A later contact correction can move the active set. The caller must
 * verify both force balance and the nonlinear bound at the delivered pose.
 */
export function prepareGarmentLimit(
  topology: IAutoMovieGarmentTopology,
  columns: number,
  limit: number,
) {
  const { flat, particles, indices } = topology;
  interface IChart {
    a: number;
    b: number;
    c: number;
    bx: number;
    by: number;
    cx: number;
    cy: number;
  }
  const charts: IChart[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const a = indices[i]!;
    const b = indices[i + 1]!;
    const c = indices[i + 2]!;
    const x = flat[b]!.x - flat[a]!.x;
    const y = flat[b]!.y - flat[a]!.y;
    const u = flat[c]!.x - flat[a]!.x;
    const v = flat[c]!.y - flat[a]!.y;
    const det = x * v - y * u;
    charts.push({
      a: particles[a]!,
      b: particles[b]!,
      c: particles[c]!,
      bx: v / det,
      by: -u / det,
      cx: -y / det,
      cy: x / det,
    });
  }
  const bound = (1 + limit) * (1 - 128 * Number.EPSILON);
  const direction = new Float64Array(3);
  const loads = new Float64Array(3 * topology.masses.length);
  const raw = new Float64Array(loads.length);
  const previous = new Float64Array(loads.length);
  const active: IChart[] = [];
  const multipliers = new Map<IChart, Float64Array>();
  function update(chart: IChart, p: Float64Array, inverse: Float64Array): void {
    const { a, b, c, bx, by, cx, cy } = chart;
    const wa = a < columns ? 0 : inverse[a]!;
    const wb = b < columns ? 0 : inverse[b]!;
    const wc = c < columns ? 0 : inverse[c]!;
    let old = multipliers.get(chart);
    let uu = 0;
    let uv = 0;
    let vv = 0;
    for (let k: number = 0; k < 3; ++k) {
      const x = p[3 * b + k]! - p[3 * a + k]!;
      const y = p[3 * c + k]! - p[3 * a + k]!;
      const u = bx * x + cx * y;
      const v = by * x + cy * y;
      uu += u * u;
      uv += u * v;
      vv += v * v;
    }
    const xx = bound * bound - uu;
    const yy = bound * bound - vv;
    if (!old && xx >= 0 && yy >= 0 && xx * yy >= uv * uv) return;
    const angle = 0.5 * Math.atan2(2 * uv, uu - vv);
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const db = bx * x + by * y;
    const dc = cx * x + cy * y;
    const da = -db - dc;
    const weight = wa * da * da + wb * db * db + wc * dc * dc;
    for (let k: number = 0; k < 3; ++k)
      direction[k] =
        db * (p[3 * b +
        k]! -
        p[3 * a +
        k]!) + dc * (p[3 * c +
        k]! -
        p[3 * a +
        k]!);
    const stretch = Math.hypot(direction[0]!, direction[1]!, direction[2]!);
    // Differentiate at the corrected pose. Restoring first would keep
    // projecting an isolated chart onto its very first tangent plane.
    let excess = stretch - bound;
    if (old) {
      for (let k: number = 0; k < 3; ++k) {
        const a0 = wa * old[k]!;
        const b0 = wb * old[3 + k]!;
        const c0 = wc * old[6 + k]!;
        if (stretch > 0)
          excess += direction[k]! / stretch * (da * a0 +
          db * b0 +
          dc * c0);
        p[3 * a + k]! += a0;
        p[3 * b + k]! += b0;
        p[3 * c + k]! += c0;
        loads[3 * a + k]! -= old[k]!;
        loads[3 * b + k]! -= old[3 + k]!;
        loads[3 * c + k]! -= old[6 + k]!;
      }
      old.fill(0);
    }
    if (!(excess > 0 && weight > 0 && stretch > 0)) return;
    if (!old) {
      old = new Float64Array(9);
      multipliers.set(chart, old);
      active.push(chart);
    }
    const scale = excess / (stretch * weight);
    for (let k: number = 0; k < 3; ++k) {
      const f = direction[k]! * scale;
      old[k] = da * f;
      old[3 + k] = db * f;
      old[6 + k] = dc * f;
      loads[3 * a + k]! += da * f;
      loads[3 * b + k]! += db * f;
      loads[3 * c + k]! += dc * f;
      p[3 * a + k]! -= wa * da * f;
      p[3 * b + k]! -= wb * db * f;
      p[3 * c + k]! -= wc * dc * f;
    }
  }

  // Alternate the strain and contact projections with Dykstra residuals.
  // Replace the previous load under the new support plane. A final
  // pass over all charts catches newly active neighbors.
  return (p: Float64Array, inverse: Float64Array, project: (q: Float64Array) => boolean | null,
    passes: number): { loads: Float64Array; active: boolean | null } => {
    loads.fill(0);
    raw.set(p);
    active.length = 0;
    multipliers.clear();
    let status = project(p);
    if (status === null) return { loads, active: null };
    for (let pass: number = 0; pass < passes; ++pass) {
      previous.set(p);
      const candidates = pass === 0 || pass + 1 === passes ? charts : active;
      for (const chart of candidates) update(chart, p, inverse);
      if (!active.length) break;
      for (let i: number = 3 * columns; i < p.length; ++i)
        p[i] = raw[i]! - inverse[Math.floor(i / 3)]! * loads[i]!;
      status = project(p);
      if (status === null) break;
      if (
        pass > 0 &&
        p.every((v, i) => Math.abs(v - previous[i]!) <= 8 * Number.EPSILON * Math.max(1, Math.abs(v)))
      ) {
        if (candidates === charts) break;
        pass = passes - 2;
      }
    }
    return { loads, active: status };
  };
}
