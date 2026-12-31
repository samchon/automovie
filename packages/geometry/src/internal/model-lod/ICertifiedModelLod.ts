import type { IAutoMovieModel } from "@automovie/interface";

import type { IReducedMeshCertificate } from "../mesh-reduction/IReducedMeshCertificate";
import type { ICertifiedModelLodTier } from "./ICertifiedModelLodTier";

/** Camera-independent set of certified geometric LOD tiers prepared for a reusable model. */
export interface ICertifiedModelLod {
  readonly eligible: boolean;
  readonly reason:
    | "certified"
    | "unprofitable"
    | "no_reducible_parts"
    | "no_certified_tiers";
  readonly original: IAutoMovieModel;
  readonly digest: string;
  readonly bounds: IReducedMeshCertificate["bounds"];
  readonly originalTriangles: number;
  readonly originalBytes: number;
  /** Groups of parts that share geometry, material, scale, locks and face groups. */
  readonly uniquePartCount: number;
  /** Reductions tried over all thresholds, one for each reducible group at each. */
  readonly uniquePartsReduced: number;
  readonly tiers: readonly ICertifiedModelLodTier[];
}
