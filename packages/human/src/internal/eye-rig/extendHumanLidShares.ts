import {
  AutoMovieGeometryHarmonicFieldOperations,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import { HUMAN_EYE_POCKET_OWNERS } from "../skin-rig/HUMAN_EYE_POCKET_OWNERS";
import type { IHumanLidRig } from "./IHumanLidRig";
import { humanFacialSkinOwner } from "./humanFacialSkinOwner";

/**
 * Extend lid motion into the outer face. The pocket's
 * rim and the samples used to locate the moving contact edge keep their
 * prescribed binding. At the far end of the binding only the head moves.
 *
 * Extend the upper and lower shares and the part of a carried face shift that
 * the lid takes over together. The same cotangent Dirichlet problem as
 * the mouth lining gives bounded shares between the two fixed boundaries.
 *
 * @param rig Bound eyes and head shares, changed in place.
 * @param mesh Rest skin with owner charts.
 * @param indices Ordered incident triangles.
 */
export function extendHumanLidShares(
  rig: IHumanLidRig,
  mesh: Pick<
    IAutoMovieConstructionRealization.IMesh,
    "positions" | "indices" | "coordinates" | "owners"
  >,
  indices: readonly number[] = mesh.indices,
): void {
  const { positions, coordinates, owners }: typeof mesh = mesh;
  const outer: readonly boolean[] = owners.map(humanFacialSkinOwner);
  const fixed: Set<number> = new Set(rig.influence.keys());
  const free: Uint8Array = new Uint8Array(positions.length / 3);
  const face: number[] = [];
  for (const side of rig.sides)
    side.vertices.forEach((v: number, i: number): void => {
      if (
        outer[coordinates[3 * v]!] && side.gaps[i]! > side.marginGap && mesh.indices.length !== 0
      ) {
        face.push(v);
        free[v] = 1;
      } else fixed.add(v);
    });
  for (const v of fixed) {
    free[v] = 0;
    // A canthus can be fixed with zero helper weight. The rim still owns the entire motion.
    if (rig.influence.has(v)) continue;
    // The conjunctival lining must stay clear of carried face targets.
    if (HUMAN_EYE_POCKET_OWNERS.has(owners[coordinates[3 * v]!]!)) {
      rig.influence.set(v, 1);
      continue;
    }
    const t: number = Math.min(
      1,
      (rig.upper[v]! + rig.lower[v]!) / SHARE_FADE,
    );
    rig.influence.set(v, AutoMovieGeometryUnitStepOperations.smoothstep(t));
  }
  if (!face.length) return;
  const field: AutoMovieGeometryHarmonicFieldOperations.IHarmonicField =
    AutoMovieGeometryHarmonicFieldOperations.prepareHarmonicField({
      positions,
      indices,
      free,
    });
  // The upper share, the lower one and the influence at every row.
  const load: Float64Array = new Float64Array(3 * field.vertices.length);
  field.boundary.row.forEach((i: number, e: number): void => {
    const v: number = field.boundary.vertex[e]!;
    const w: number = field.boundary.weight[e]!;
    const mask: number | undefined = rig.influence.get(v);
    if (mask === undefined) return;
    load[3 * i]! += w * rig.upper[v]!;
    load[3 * i + 1]! += w * rig.lower[v]!;
    load[3 * i + 2]! += w * mask;
  });
  const shares: Float64Array = field.solve(load, 3);
  for (const v of face) {
    const i: number = field.row[v]!;
    if (i === -1) continue;
    // Conjugate-gradient roundoff can put a share outside the simplex.
    const u: number = Math.max(0, shares[3 * i]!);
    const l: number = Math.max(0, shares[3 * i + 1]!);
    const scale: number = Math.max(1, u + l);
    rig.upper[v] = u / scale;
    rig.lower[v] = l / scale;
    rig.influence.set(v, Math.max(0, Math.min(1, shares[3 * i + 2]!)));
  }
}

/** Own: the lid share past which a vertex takes no carried face shift. */
const SHARE_FADE: number = 0.05;
