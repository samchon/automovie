import type { IAutoMovieVector3 } from "@automovie/interface";

/** Camera-independent geometric error certificate for a reduced triangle mesh. */
export interface IReducedMeshCertificate {
  readonly certified: boolean;
  readonly reason:
    | "certified"
    | "unprofitable"
    | "invalid_input"
    | "locked_vertex_lost"
    | "invalid_topology"
    | "forward_uncertified"
    | "reverse_uncertified";
  readonly requestedError: number;
  readonly forwardError: number;
  readonly reverseError: number;
  readonly twoSidedError: number;
  /** Greatest angle between matched face normals, accurate to 1e-12 degrees. */
  readonly maxNormalAngleDegrees: number;
  readonly lockedVertexCount: number;
  readonly sourceTriangleCount: number;
  readonly reducedTriangleCount: number;
  readonly subdivisions: number;
  readonly bounds: {
    readonly min: IAutoMovieVector3;
    readonly max: IAutoMovieVector3;
    readonly sphere: {
      readonly center: IAutoMovieVector3;
      readonly radius: number;
    };
  };
  readonly digest: string;
}
