import type { IAutoMovieTessellateParametricAtlas64 } from "@automovie/interface";

import { adjacentFloat64 } from "../../binary64/binary64Operations";
import { upperSum } from "../../shape-separation/upperSum";
import { boundPositiveProduct64 } from "./boundPositiveProduct64";
import type { IAtlasSteps64 } from "./IAtlasSteps64";

/**
 * Bound linear interpolation on every triangle in a lattice cell.
 *
 * Taylor expansion at the barycentre cancels the linear terms. The weighted
 * variance of a coordinate in an interval of width h is at most h²/4.
 * Cauchy-Schwarz bounds the mixed moment by the product of the two half
 * widths. These bounds also cover a fan or a split side within the cell.
 */
export function boundAtlasSteps64(
  patch: IAutoMovieTessellateParametricAtlas64.IPatch,
  bounds: IAutoMovieTessellateParametricAtlas64.IBounds,
  maxVertices: number,
): IAtlasSteps64 {
  const fixedU: boolean = typeof patch.stepsU === "number";
  const fixedV: boolean = typeof patch.stepsV === "number";
  let u: number = typeof patch.stepsU === "number" ? patch.stepsU : 1;
  let v: number = typeof patch.stepsV === "number" ? patch.stepsV : 1;
  const target: number = Math.min(
    typeof patch.stepsU === "number" ? Infinity : patch.stepsU.deviationMm,
    typeof patch.stepsV === "number" ? Infinity : patch.stepsV.deviationMm,
  );
  const targetMm: number | null = fixedU && fixedV ? null : target;
  for (;;) {
    const hu: number = width(u);
    const hv: number = width(v);
    const uu: number = term(bounds.uu, hu, hu, 0.125);
    const uv: number = term(bounds.uv, hu, hv, 0.25);
    const vv: number = term(bounds.vv, hv, hv, 0.125);
    const interpolationMm: number = upperSum(upperSum(uu, uv), vv);
    const kept: boolean = upperSum(interpolationMm, bounds.pointErrorMm) <= target;
    const result: IAtlasSteps64 = { u, v, deviationMm: null, interpolationMm, targetMm, kept };
    if (kept || targetMm === null || bounds.pointErrorMm >= target) return result;
    // Fixed axes cannot reduce their pure term. Never spend the mesh budget
    // on a refinement that cannot affect the residual.
    const floor: number = upperSum(bounds.pointErrorMm, fixedU ? uu : fixedV ? vv : 0);
    if (floor >= target) return result;
    const growU: boolean = !fixedU && (uu > 0 || uv > 0) && (u + 2) * (v + 1) <= maxVertices;
    const growV: boolean = !fixedV && (vv > 0 || uv > 0) && (u + 1) * (v + 2) <= maxVertices;
    if (!growU && !growV) return result;
    // Compare the reductions per added vertex. Recheck the outward bound
    // after each choice. Only the choice uses this rounded estimate.
    const gainU: number = (uu * ((2 * u + 1) / (u + 1)) + uv) / (u + 1) / (v + 1);
    const gainV: number = (vv * ((2 * v + 1) / (v + 1)) + uv) / (v + 1) / (u + 1);
    if (growU && (!growV || gainU > gainV || (gainU === gainV && u <= v))) ++u;
    else ++v;
  }

  function width(count: number): number {
    // Exact dyadic grids need no margin. Otherwise each endpoint in [0,1]
    // rounds by at most half an ulp at one.
    if (Number.isSafeInteger(count) && count <= 0x80000000 && (count & (count - 1)) === 0)
      return 1 / count;
    return upperSum(adjacentFloat64(1 / count, true), Number.EPSILON);
  }

  function term(norm: number, a: number, b: number, factor: number): number {
    const first: number = boundPositiveProduct64(norm, a, true);
    return boundPositiveProduct64(boundPositiveProduct64(first, b, true), factor, true);
  }
}
