import type { IAutoMovieModel } from "@automovie/interface";

import type { IReducedMeshCertificate } from "../mesh-reduction/IReducedMeshCertificate";

/** One camera-independent certified geometric LOD tier for a model. */
export interface ICertifiedModelLodTier {
  readonly error: number;
  readonly model: IAutoMovieModel;
  readonly certificate: IReducedMeshCertificate;
  readonly originalTriangles: number;
  readonly reducedTriangles: number;
  readonly originalBytes: number;
  readonly reducedBytes: number;
  readonly reducedPartCount: number;
}
