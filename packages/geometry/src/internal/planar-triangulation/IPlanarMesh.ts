import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** Counterclockwise triangles over plan points, which take new points and other diagonals. */
export interface IPlanarMesh {
  /** The vertices. A vertex may be added at the end and then inserted. */
  readonly points: AutoMovieVector2Tuple[];

  /** The vertex across each directed edge of a triangle, on its left. An edge of the rim has no reverse. */
  readonly across: Map<number, number>;

  /** Directed edges that no flip takes away, each with its reverse. */
  readonly fixed: Set<number>;

  /** One neighbour of each vertex, to which it has a directed edge. */
  readonly near: readonly number[];

  /** Add a triangle. */
  readonly put: (a: number, b: number, c: number) => void;

  /** Side of the edge from `a` to `b` on which `c` lies, by its exact sign: above 0 on the left. */
  readonly turn: (a: number, b: number, c: number) => number;

  /**
   * Join a vertex to the triangle that holds it and flip the edges around it.
   *
   * @returns Whether any triangle holds it.
   */
  readonly insert: (vertex: number) => boolean;

  /** Replace the edge between two triangles by their other diagonal and give its two ends. */
  readonly swap: (a: number, b: number) => readonly [number, number];

  /** Flip these edges, and what they pass on, until none is worse than its other diagonal. */
  readonly flip: (edges: number[]) => void;
}
