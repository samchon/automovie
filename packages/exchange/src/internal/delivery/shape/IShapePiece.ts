import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

/** Checked correspondence and exact packed row count per transported target. */
export interface IShapePiece {
  mesh: IAutoMovieMesh;
  vertices: Uint32Array | null;
  rows: number[];

  /** The template's target of the same name for each transported one, with its driver. */
  targets: readonly (IAutoMovieMeshMorphTarget | undefined)[];
}
