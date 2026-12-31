import type { IAutoMovieVector3 } from "@automovie/interface";

/** Triangles of a laid sheet that can be changed one by one, with the triangles around each point. */
export interface ISheetNet {
  /** Places of the points, metres. */
  readonly points: IAutoMovieVector3[];

  /** Triangles in the order in which they were made. */
  readonly cells: readonly ISheetNet.ICell[];

  /** List the triangles at a point. */
  around(point: number): readonly number[];

  /** List the triangles that have an edge. */
  on(a: number, b: number): readonly number[];

  /** Add a triangle to a piece. */
  add(piece: number, corners: ISheetNet.ICell["corners"]): void;

  /** Divide an edge and the triangles on it at a new point. */
  splitEdge(a: number, b: number, place: IAutoMovieVector3): number;

  /** Divide a triangle into three around a new point. */
  splitCell(cell: number, place: IAutoMovieVector3): number;

  /** Give some triangles at a point a new point in its stead. */
  detach(point: number, cells: readonly number[], place: IAutoMovieVector3): number;
}
export namespace ISheetNet {
  /** One triangle. */
  export interface ICell {
    /** Piece of the sheet in whose plane it lies. */
    readonly piece: number;

    /** Its points in the winding of the sheet. */
    readonly corners: readonly [number, number, number];
  }
}
