import type { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";

/**
 * Project the required force onto the cone of actual contact normals.
 * A pressure at barycentric weights w contributes w_i n to each free
 * corner. Projected Gauss-Seidel minimizes the mass-weighted residual
 * one nonnegative load at a time, as in MuJoCo's mj_solPGS. A stalled
 * projection cannot certify support. No envelope multipliers enter it.
 */
export function checkSkirtSupport(
  cut: Skirt.ICut,
  settings: Skirt.IEquilibrium,
  indices: readonly number[],
  residual: Float64Array,
  contacts: readonly Contact.ISupport[],
): Skirt.ISkinBalance {
  const { masses, rims } = cut.topology;
  const columns: number = rims[0]!.particles.length;
  const scale: number = Math.sqrt(cut.drops.at(-1)! / 9.80665);
  const rows = contacts.map(({ cloth, normal }) => {
    const terms: { i: number; weight: number; inverse: number }[] = [];
    let diagonal: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      const v: number = indices[3 * cloth.face + k]!;
      const weight: number = cloth.weights[k]!;
      if (v < columns || weight === 0) continue;
      const inverse: number = weight / masses[v]!;
      diagonal += weight * inverse;
      terms.push({ i: 3 * v, weight, inverse });
    }
    return { normal, terms, diagonal, force: 0 };
  });
  function acceleration(): number {
    let peak: number = 0;
    for (let v: number = columns; v < masses.length; ++v)
      peak = Math.max(peak, Math.hypot(residual[3*v]!, residual[3*v+1]!, residual[3*v+2]!) / masses[v]!);
    return peak;
  }
  let peak: number = acceleration();
  for (let sweep: number = 0; sweep < settings.iterations && peak * scale > settings.speed; ++sweep) {
    let changed: boolean = false;
    for (const row of rows) {
      if (!row.diagonal) continue;
      const { x, y, z } = row.normal;
      let deficit: number = 0;
      for (const { i, inverse } of row.terms)
        deficit += inverse * (x * residual[i]! + y * residual[i+1]! + z * residual[i+2]!);
      const next: number = Math.max(0, row.force + deficit / row.diagonal);
      const delta: number = next - row.force;
      if (!delta) continue;
      changed = true;
      row.force = next;
      for (const { i, weight } of row.terms) {
        residual[i]! -= delta * weight * x;
        residual[i+1]! -= delta * weight * y;
        residual[i+2]! -= delta * weight * z;
      }
    }
    if (!changed) break;
    peak = acceleration();
  }
  let vertical: number = 0;
  for (const { terms, force, normal } of rows)
    for (const { weight } of terms) vertical += force * normal.y * weight;
  return { status: peak * scale <= settings.speed ? "balanced" : "unresolved",
    contacts: contacts.length, acceleration: peak, vertical };
}
