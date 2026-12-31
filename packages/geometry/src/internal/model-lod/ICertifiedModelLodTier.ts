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
  /**
   * Vertex and index buffers of the whole tier, a shared one counted once. It can exceed
   * `originalBytes` where only some of the parts that shared a buffer are reduced.
   */
  readonly reducedBytes: number;
  readonly reducedPartCount: number;
}
