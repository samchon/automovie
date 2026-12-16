import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtEnergy } from "./ISkirtEnergy";

/**
 * Resolve the two yarn stretches and their coupling at a refused edge.
 * As in Müller et al., Strain Based Dynamics (2014), compute
 * C = FᵀF in the panel's orthonormal yarn basis, F = Ds Dm⁻¹.
 * Its off-diagonal contributes to a diagonal edge even at unit yarn
 * lengths. The largest singular value bounds every directional stretch.
 */
export function inspectSkirtStrain(
  cut: Skirt.ICut,
  waist: IAutoMovieVector3,
  settings: ISkirtEnergy,
  positions: Float64Array,
  edge?: ISkirtEdge,
  loads?: Float64Array,
) {
  if (!edge || !settings.potential) return undefined;
  const { indices, flat, panels, particles, masses, rims } = cut.topology;
  const p: Float64Array = positions.slice();
  for (let i: number = 0; i < p.length; i += 3) {
    p[i]! -= waist.x;
    p[i+1]! -= waist.y;
    p[i+2]! -= waist.z;
  }
  const gradient: Float64Array = loads ?? new Float64Array(p.length);
  if (!loads) {
    // A later, incomplete solve may have replaced the earlier loads.
    const measured = settings.potential.evaluate(p, gradient);
    if (!measured.success) return undefined;
    for (let i: number = 0; i < masses.length; ++i) gradient[3*i+1]! += masses[i]! * 9.80665;
  }
  const faces = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const j0: number = indices[i]!;
    const j1: number = indices[i+1]!;
    const j2: number = indices[i+2]!;
    const i0: number = particles[j0]!;
    const i1: number = particles[j1]!;
    const i2: number = particles[j2]!;
    if (i0 !== edge.a && i1 !== edge.a && i2 !== edge.a) continue;
    if (i0 !== edge.b && i1 !== edge.b && i2 !== edge.b) continue;
    const grain = cut.pattern.panels.find(({ id }) => id === panels[j0])?.grain;
    if (!grain) return undefined;
    const length: number = Math.hypot(grain.x, grain.y);
    const gx: number = grain.x / length;
    const gy: number = grain.y / length;
    const a = flat[j0]!;
    const b = flat[j1]!;
    const c = flat[j2]!;
    const x: number = b.x - a.x;
    const y: number = b.y - a.y;
    const u: number = c.x - a.x;
    const v: number = c.y - a.y;
    const det: number = x*v - y*u;
    if (!(det > 0 && length > 0)) return undefined;
    let uu: number = 0;
    let uv: number = 0;
    let vv: number = 0;
    for (let j: number = 0; j < 3; ++j) {
      const along: number = p[3*i1+j]! - p[3*i0+j]!;
      const across: number = p[3*i2+j]! - p[3*i0+j]!;
      const dx: number = (along*v - across*y) / det;
      const dy: number = (across*x - along*u) / det;
      const warp: number = dx*gx + dy*gy;
      const weft: number = dy*gx - dx*gy;
      uu += warp*warp;
      uv += warp*weft;
      vv += weft*weft;
    }
    const principal: number = Math.sqrt((uu + vv + Math.hypot(uu - vv, 2*uv)) / 2);
    if (!Number.isFinite(principal)) return undefined;
    faces.push({
      face: i / 3, principal,
      warp: Math.sqrt(uu), weft: Math.sqrt(vv), coupling: uv,
    });
  }
  // External load in newtons required to balance elastic forces and gravity.
  const required = [edge.a, edge.b].map((i) => ({
    vertex: i, pin: i < rims[0]!.particles.length,
    x: gradient[3*i]!, y: gradient[3*i+1]!, z: gradient[3*i+2]!,
  }));
  if (!faces.length || !required.every(({ x, y, z }) => [x, y, z].every(Number.isFinite))) return undefined;
  return { faces, required };
}
