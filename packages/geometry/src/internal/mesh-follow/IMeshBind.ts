import type { MeshFollowVector } from "./MeshFollowVector";

/** How the neutral skin carries one corner of the lattice round the bound points. */
export interface IMeshBind {
  /** Skin rows of the face that holds the point of the skin nearest to the corner. */
  readonly rows: IMeshBind.Vector;

  /** Barycentric shares of the nearest point. None is negative and they add up to one. */
  readonly shares: IMeshBind.Vector;

  /** Way in metres from that point to the corner: along the face's first edge, off the face and across the edge. */
  readonly offset: IMeshBind.Vector;
}
export namespace IMeshBind {
  export type Vector = MeshFollowVector;
}
