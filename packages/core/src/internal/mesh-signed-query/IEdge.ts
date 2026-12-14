import type { ISignedMeshNormal } from "./ISignedMeshNormal";

/*
 * One welded edge: its lower and higher vertex identities, the sum of its
 * incident face normals (its pseudonormal), its incident triangle count, and
 * low-to-high uses minus high-to-low uses, zero when paired oppositely.
 */
export interface IEdge {
  low: number;
  high: number;
  normal: ISignedMeshNormal;
  count: number;
  balance: number;
}
