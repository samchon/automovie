import { AutoMovieGeometryMeshReduction } from "../../geometry/mesh/AutoMovieGeometryMeshReduction";
import type { IProjectedMeshErrorView } from "../mesh-reduction/IProjectedMeshErrorView";
import type { ICertifiedModelLod } from "./ICertifiedModelLod";
import type { ICertifiedModelLodSelection } from "./ICertifiedModelLodSelection";

/**
 * Deterministically select the coarsest certified LOD tier that satisfies every
 * supplied view (supporting zoom between choices and shutter spans), falling back
 * to the exact original model whenever any view is uncertified or uncertain (#8763).
 */
export function selectCertifiedModelLod(
  prepared: ICertifiedModelLod,
  views: IProjectedMeshErrorView | readonly IProjectedMeshErrorView[],
): ICertifiedModelLodSelection {
  if (!prepared.eligible) {
    return {
      tierIndex: null,
      model: prepared.original,
      reason: prepared.reason === "unprofitable" ? "unprofitable" : "no_tiers",
      pixelError: 0,
      triangles: prepared.originalTriangles,
    };
  }
  const list: readonly IProjectedMeshErrorView[] = Array.isArray(views)
    ? views
    : [views];
  if (list.length === 0) {
    return {
      tierIndex: null,
      model: prepared.original,
      reason: "fallback_full",
      pixelError: 0,
      triangles: prepared.originalTriangles,
    };
  }

  // Evaluate from coarsest tier to finest; admit a tier only if EVERY view certifies.
  for (let i: number = prepared.tiers.length - 1; i >= 0; --i) {
    const tier = prepared.tiers[i]!;
    let worstPixelError: number = 0;
    let allCertified: boolean = true;
    for (let v: number = 0; v < list.length; ++v) {
      const check = AutoMovieGeometryMeshReduction.certifyProjectedError(
        tier.certificate,
        list[v]!,
      );
      if (!check.certified) {
        allCertified = false;
        break;
      }
      if (check.pixelError > worstPixelError) worstPixelError = check.pixelError;
    }
    if (allCertified) {
      return {
        tierIndex: i,
        model: tier.model,
        reason: "tier",
        pixelError: worstPixelError,
        triangles: tier.reducedTriangles,
      };
    }
  }

  return {
    tierIndex: null,
    model: prepared.original,
    reason: "fallback_full",
    pixelError: 0,
    triangles: prepared.originalTriangles,
  };
}
