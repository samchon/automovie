import type { ICageDart } from "./ICageDart";

/** Faces and neighbors of every vertex of a quad cage. */
export interface ICageLinks {
  readonly quads: Int32Array;
  readonly faces: readonly (readonly number[])[];
  readonly neighbors: readonly (readonly number[])[];
  /** Neighbors across sharp edges. */
  readonly creased: readonly (readonly number[])[];
  /** 1 for a vertex on an edge of one face. */
  readonly border: Uint8Array;
  /** Weights of the vertices where one crease ends inside the surface. */
  readonly darts: ReadonlyMap<number, ICageDart>;
}
