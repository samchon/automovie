import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import { visitGarmentStrain } from "../garment-section/visitGarmentStrain";
import type { ISkirtEdge } from "./ISkirtEdge";

/** Locate whole-sheet extrema and explain the two incident charts at a reported edge. */
export function measureSkirtStrain(
  cut: Skirt.ICut,
  p: Float64Array,
  edge?: ISkirtEdge,
) {
  const { indices, particles } = cut.topology;
  // Keep first witnesses in face order. Ratios are current length
  // per material metre. These directions need not be mesh edges.
  const peak = {
    warp: { face: -1, ratio: 0 },
    weft: { face: -1, ratio: 0 },
    positiveBias: { face: -1, ratio: 0 },
    negativeBias: { face: -1, ratio: 0 },
    principal: { face: -1, ratio: 0 },
  };
  function observe(high: typeof peak.warp, face: number, ratio: number): void {
    if (ratio > high.ratio) {
      high.face = face;
      high.ratio = ratio;
    }
  }
  const faces: {
    face: number; principal: number; warp: number; weft: number;
    coupling: number; area: number; shear: number;
  }[] = [];
  let shear = 0;
  let minimum = Infinity;
  const valid = visitGarmentStrain(
    cut.topology,
    cut.pattern,
    p,
    (
      face,
      principal,
      area,
      angle,
      warp,
      weft,
      coupling,
      positiveBias,
      negativeBias,
    ) => {
      minimum = Math.min(minimum, area / principal);
      shear = Math.max(shear, Math.abs(angle));
      observe(peak.warp, face, warp);
      observe(peak.weft, face, weft);
      observe(peak.positiveBias, face, positiveBias);
      observe(peak.negativeBias, face, negativeBias);
      observe(peak.principal, face, principal);
      if (!edge) return;
      const i0 = particles[indices[3 * face]!]!;
      const i1 = particles[indices[3 * face + 1]!]!;
      const i2 = particles[indices[3 * face + 2]!]!;
      if (i0 !== edge.a && i1 !== edge.a && i2 !== edge.a) return;
      if (i0 !== edge.b && i1 !== edge.b && i2 !== edge.b) return;
      faces.push({ face, principal, warp, weft, coupling, area, shear: angle });
    },
  );
  if (
    !valid ||
    !Object.values(peak).every(({ face, ratio }) => face >= 0 && Number.isFinite(ratio))
  )
    return undefined;
  return { faces, peak, shear, minimum };
}
