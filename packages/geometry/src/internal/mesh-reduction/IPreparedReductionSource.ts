import type { IPreparedReductionSurface } from "./IPreparedReductionSurface";
import type { IReducedMeshCertificate } from "./IReducedMeshCertificate";

/**
 * Reusable source bounds and prepared triangle surface shared across repeated
 * or retry reduced-mesh certifications against the same source mesh.
 */
export interface IPreparedReductionSource {
  readonly bounds: IReducedMeshCertificate["bounds"];
  readonly surface: IPreparedReductionSurface | null;
}
