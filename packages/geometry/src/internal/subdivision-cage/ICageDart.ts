/** Limit weights of a vertex where one crease ends inside the surface. */
export interface ICageDart {
  /** Weight of the vertex itself. */
  readonly center: number;
  /** Weights of its neighbors, in the order of the links. */
  readonly neighbors: readonly number[];
  /** Weights of the centers of its faces, in the order of the links. */
  readonly faces: readonly number[];
}
