import type { IAutoMovieMesh } from "@automovie/interface";

/** Checked correspondence and exact packed row count per transported target. */
export interface IShapePiece {
  mesh: IAutoMovieMesh;
  vertices: Uint32Array | null;
  rows: number[];
}
