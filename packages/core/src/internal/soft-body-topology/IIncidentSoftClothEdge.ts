/** An edge's first incident face while the mesh is read. */
export interface IIncidentSoftClothEdge {
  forward: boolean;
  opposite: number;
  shared: boolean;
}
