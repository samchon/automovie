import type { IAutoMovieVector2 } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEdge } from "./ISkirtEdge";

/**
 * Locate the strongest stretches across the sheet and resolve
 * the two yarn stretches and their coupling at the reported edge.
 * As in Müller et al., Strain Based Dynamics (2014), compute
 * C = FᵀF in the panel's orthonormal yarn basis, F = Ds Dm⁻¹.
 * Its off-diagonal contributes to a diagonal edge even at unit yarn
 * lengths. The largest singular value bounds every directional stretch.
 */
export function measureSkirtStrain(cut: Skirt.ICut, p: Float64Array, edge?: ISkirtEdge) {
  const { indices, flat, panels, particles } = cut.topology;
  const grains: Map<string, IAutoMovieVector2> = new Map();
  for (const { id, grain } of cut.pattern.panels) {
    const length: number = Math.hypot(grain.x, grain.y);
    if (!(length > 0 && Number.isFinite(length))) return undefined;
    grains.set(id, { x: grain.x / length, y: grain.y / length });
  }
  // Keep first witnesses in face order. Ratios are current length
  // per material metre. These directions need not be mesh edges.
  const peak = {
    warp: { face: -1, ratio: 0 }, weft: { face: -1, ratio: 0 },
    positiveBias: { face: -1, ratio: 0 }, negativeBias: { face: -1, ratio: 0 },
    principal: { face: -1, ratio: 0 },
  };
  function observe(high: typeof peak.warp, face: number, ratio: number): void {
    if (ratio > high.ratio) {
      high.face = face;
      high.ratio = ratio;
    }
  }
  const faces = [];
  const alongYarn: Float64Array = new Float64Array(3);
  const acrossYarn: Float64Array = new Float64Array(3);
  let shear: number = 0;
  let minimum: number = Infinity;
  for (let i: number = 0; i < indices.length; i += 3) {
    const j0: number = indices[i]!;
    const j1: number = indices[i+1]!;
    const j2: number = indices[i+2]!;
    const i0: number = particles[j0]!;
    const i1: number = particles[j1]!;
    const i2: number = particles[j2]!;
    const grain = grains.get(panels[j0]!);
    if (!grain) return undefined;
    const { x: gx, y: gy } = grain;
    const a = flat[j0]!;
    const b = flat[j1]!;
    const c = flat[j2]!;
    const x: number = b.x - a.x;
    const y: number = b.y - a.y;
    const u: number = c.x - a.x;
    const v: number = c.y - a.y;
    const det: number = x*v - y*u;
    if (!(det > 0)) return undefined;
    let uu: number = 0;
    let uv: number = 0;
    let vv: number = 0;
    let plus: number = 0;
    let minus: number = 0;
    for (let j: number = 0; j < 3; ++j) {
      const along: number = p[3*i1+j]! - p[3*i0+j]!;
      const across: number = p[3*i2+j]! - p[3*i0+j]!;
      const dx: number = (along*v - across*y) / det;
      const dy: number = (across*x - along*u) / det;
      const warp: number = dx*gx + dy*gy;
      const weft: number = dy*gx - dx*gy;
      alongYarn[j] = warp;
      acrossYarn[j] = weft;
      uu += warp*warp;
      uv += warp*weft;
      vv += weft*weft;
      // Apply F to the two bias directions before squaring to avoid
      // cancellation in the shorter direction under large shear.
      plus += (warp + weft) ** 2;
      minus += (warp - weft) ** 2;
    }
    const principal: number = Math.sqrt((uu + vv + Math.hypot(uu - vv, 2*uv)) / 2);
    if (!Number.isFinite(principal)) return undefined;
    const face: number = i / 3;
    const warp: number = Math.sqrt(uu);
    const weft: number = Math.sqrt(vv);
    // The Gram determinant loses the smaller stretch as the yarns align.
    const area: number = Math.hypot(
      alongYarn[1]! * acrossYarn[2]! - alongYarn[2]! * acrossYarn[1]!,
      alongYarn[2]! * acrossYarn[0]! - alongYarn[0]! * acrossYarn[2]!,
      alongYarn[0]! * acrossYarn[1]! - alongYarn[1]! * acrossYarn[0]!,
    );
    if (!(area > 0 && Number.isFinite(area))) return undefined;
    minimum = Math.min(minimum, area / principal);
    shear = Math.max(shear, Math.atan2(Math.abs(uv), area));
    observe(peak.warp, face, warp);
    observe(peak.weft, face, weft);
    observe(peak.positiveBias, face, Math.sqrt(plus / 2));
    observe(peak.negativeBias, face, Math.sqrt(minus / 2));
    observe(peak.principal, face, principal);
    if (!edge) continue;
    if (i0 !== edge.a && i1 !== edge.a && i2 !== edge.a) continue;
    if (i0 !== edge.b && i1 !== edge.b && i2 !== edge.b) continue;
    faces.push({ face, principal, warp, weft, coupling: uv });
  }
  if (!Object.values(peak).every(({ face, ratio }) => face >= 0 && Number.isFinite(ratio))) return undefined;
  return { faces, peak, shear, minimum };
}
