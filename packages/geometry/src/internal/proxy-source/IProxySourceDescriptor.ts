import type { IReducedMeshCertificate } from "../mesh-reduction/IReducedMeshCertificate";

/** Camera-independent reusable source descriptor and profitability gate for baked image proxies (#8764). */
export interface IProxySourceDescriptor {
  readonly eligible: boolean;
  readonly reason:
    | "eligible"
    | "unprofitable"
    | "dynamic_deformation"
    | "cost_unprofitable"
    | "empty_model";
  readonly digest: string;
  readonly bounds: IReducedMeshCertificate["bounds"];
  readonly depthThickness: number;
  readonly fullTriangles: number;
  readonly fullGeometryBytes: number;
  readonly estimatedTotalProxyBytes: number;
  readonly amortizedSavingsBytes: number;
}
