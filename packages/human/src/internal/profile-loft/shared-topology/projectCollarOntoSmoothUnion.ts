import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { HumanSkinManifold } from "./HumanSkinManifold";
import type { IPackedSketchSolid } from "./IPackedSketchSolid";
import { createSolidDistanceHit } from "./createSolidDistanceHit";
import { evalPackedSolidSD } from "./evalPackedSolidSD";
import { smoothUnionSD } from "./smoothUnionSD";

/**
 * Fit collar vertices to the local union of two or three sampled slabs.
 * Follow the working normals and mirror the fit for paired drawings.
 */
export function projectCollarOntoSmoothUnion(
  builder: HumanSkinManifold,
  vertices: readonly number[],
  normals: { readonly nx: Float64Array; readonly ny: Float64Array; readonly nz: Float64Array },
  solidA: IPackedSketchSolid,
  solidB: IPackedSketchSolid,
  kAB: number,
  maxDispMm: number,
  symmetric: boolean,
  solidC?: IPackedSketchSolid,
  kC: number = 0,
  blendBCFirst: boolean = false,
  reflectTrunk: boolean = false,
): void {
  const hitA = createSolidDistanceHit();
  const hitB = createSolidDistanceHit();
  const hitC = createSolidDistanceHit();
  const searchReach: number = Math.max(maxDispMm + kAB + 12, 48);

  for (let i: number = 0; i < vertices.length; ++i) {
    const v: number = vertices[i]!;
    const bx: number = builder.getX(v);
    const by: number = builder.getY(v);
    const bz: number = builder.getZ(v);
    const mv: number = builder.getMirror(v);
    const isMidline: boolean = mv === v;
    const hnx: number = isMidline ? 0 : normals.nx[v]!;
    const hny: number = normals.ny[v]!;
    const hnz: number = normals.nz[v]!;
    const hLen: number = AutoMovieGeometryMath.hypot(hnx, hny, hnz);
    if (hLen < 1e-6) continue;
    const dnx: number = hnx / hLen;
    const dny: number = hny / hLen;
    const dnz: number = hnz / hLen;

    let qx: number = bx;
    let qy: number = by;
    let qz: number = bz;
    let displacement: number = 0;
    let valid: boolean = false;

    for (let iter: number = 0; iter < 5; ++iter) {
      // Both arms and both thighs meet one symmetric trunk. Read the
      // same half of each triangulated profile so its diagonal stays fixed.
      const okA: boolean = evalPackedSolidSD(solidA, reflectTrunk ? -qx : qx, qy, qz, searchReach, hitA);
      const okB: boolean = evalPackedSolidSD(solidB, qx, qy, qz, searchReach, hitB);
      if (!okA && !okB) break;
      const dA: number = okA ? hitA.sd : searchReach;
      let dB: number = okB ? hitB.sd : searchReach;
      let fVal: number;
      if (solidC !== undefined && Math.abs(qx) <= kC + 24) {
        const okC: boolean = evalPackedSolidSD(solidC, qx, qy, qz, searchReach, hitC);
        if (okC) {
          if (blendBCFirst) {
            // Exact HUMAN_SKIN_ASSEMBLY order: union(hip, trunk, pair(leg, groin)) = smoothUnion(dA, smoothUnion(dB, dC, kC), kAB)
            dB = smoothUnionSD(dB, hitC.sd, kC);
            fVal = smoothUnionSD(dA, dB, kAB);
          } else {
            fVal = smoothUnionSD(smoothUnionSD(dA, dB, kAB), hitC.sd, kC);
          }
        } else {
          fVal = smoothUnionSD(dA, dB, kAB);
        }
      } else {
        fVal = smoothUnionSD(dA, dB, kAB);
      }

      valid = true;
      if (Math.abs(fVal) <= 0.02) break;
      // This is a line search. Constrain its one degree of freedom, and
      // stop when the next step asks for the same endpoint again.
      const step: number = Math.max(-10, Math.min(10, -fVal * 0.92));
      const next: number = Math.max(-maxDispMm, Math.min(maxDispMm, displacement + step));
      if (next === displacement) break;
      displacement = next;
      qx = isMidline ? 0 : bx + dnx * displacement;
      qy = by + dny * displacement;
      qz = bz + dnz * displacement;
    }

    if (!valid) continue;
    builder.setPositionXYZ(v, qx, qy, qz);
    if (symmetric && mv >= 0 && mv !== v) {
      builder.setPositionXYZ(mv, -qx, qy, qz);
    }
  }
}
