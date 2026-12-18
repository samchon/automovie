import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/**
 * Records of the Clipper2 scanline sweep over integer points.
 *
 * The sweep runs from the greatest y to the least, so an edge's `bot` has the
 * greater y and `top` the lesser one.
 */
export namespace IPolygonSweep {
  /** One input corner in its ring. */
  export interface IVertex {
    readonly pt: IAutoMoviePlanarPoint;
    next: IVertex;
    prev: IVertex;
    localMax: boolean;
    localMin: boolean;
  }

  /** A vertex where a descending and an ascending bound meet. */
  export interface IMinimum {
    readonly vertex: IVertex;

    /** Whether the ring is subtracted rather than kept. */
    readonly clip: boolean;
  }

  /** One corner of an output path, in a circular list. */
  export interface IOutPoint {
    pt: IAutoMoviePlanarPoint;
    next: IOutPoint;
    prev: IOutPoint;
    record: IOutRecord;
    horizontal: boolean;
  }

  /** One output path, open at both edges while the sweep builds it. */
  export interface IOutRecord {
    readonly index: number;
    owner: IOutRecord | null;
    front: IEdge | null;
    back: IEdge | null;
    points: IOutPoint | null;
    splits: IOutRecord[] | null;
    visitedBy: IOutRecord | null;
    bounds: IBounds | null;
    path: IAutoMoviePlanarPoint[];
    placed: INode | null;
  }

  /** Extents of one output path. */
  export interface IBounds {
    readonly minX: number;
    readonly minY: number;
    readonly maxX: number;
    readonly maxY: number;
  }

  /** One active edge, linked left to right at the current scanline. */
  export interface IEdge {
    bot: IAutoMoviePlanarPoint;
    top: IAutoMoviePlanarPoint;
    currX: number;
    dx: number;
    readonly windDx: 1 | -1;
    windCount: number;

    /** Winding of the other set of rings. */
    windOther: number;
    record: IOutRecord | null;
    prev: IEdge | null;
    next: IEdge | null;
    prevSorted: IEdge | null;
    nextSorted: IEdge | null;
    jump: IEdge | null;
    vertexTop: IVertex;
    readonly minimum: IMinimum;
    leftBound: boolean;
    joined: "none" | "left" | "right";
  }

  /** A crossing of two edges inside one scanbeam. */
  export interface ICrossing {
    readonly pt: IAutoMoviePlanarPoint;
    readonly left: IEdge;
    readonly right: IEdge;
  }

  /** A horizontal run of output points that may join another run. */
  export interface IHorizontal {
    left: IOutPoint;
    right: IOutPoint | null;
    leftToRight: boolean;
  }

  /** Two output points whose runs share a horizontal. */
  export interface IHorizontalJoin {
    readonly first: IOutPoint;
    readonly second: IOutPoint;
  }

  /** One ring of the result with the rings directly inside it. */
  export interface INode {
    readonly path: IAutoMoviePlanarPoint[];
    readonly children: INode[];
  }
}
