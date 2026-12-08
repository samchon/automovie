import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import type { ISignedMeshNormal } from "./ISignedMeshNormal";
import type { ITriangleSegment } from "./ITriangleSegment";

/*
 * One admitted triangle: its original ordinal, first corner `a`, edges `ab` and
 * `ac`, unit winding normal, the Gram terms `aa`, `bb`, `abac` and their
 * positive determinant for barycentric projection, and its three closed edge
 * segments in corner order.
 */
export interface ITriangle extends IAutoMovieMeshQueryHierarchy.IEntry {
  id: number;
  a: number[];
  ab: number[];
  ac: number[];
  normal: ISignedMeshNormal;
  aa: number;
  bb: number;
  abac: number;
  determinant: number;
  segments: ITriangleSegment[];
}
