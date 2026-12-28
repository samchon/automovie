import type { AutoMovieGeometrySheetMeshOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelYieldSheet,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A part of a model that was laid out as a sheet, in the frame of the root. */
export interface ILaidSheet {
  /** Id of the limp part. */
  readonly part: string;

  /** Ids of the parts that it is in the model. */
  readonly parts: readonly string[];

  /** Id of the loose part that it becomes. */
  readonly id: string;

  /** What the declaration states of it. */
  readonly give: IAutoMovieModelYieldSheet;

  /** Its points. */
  readonly points: readonly IAutoMovieVector3[];

  /** The flat pieces that it is joined of, one or more. */
  readonly pieces: readonly ILaidSheet.IPiece[];

  /** Three point numbers for each triangle, piece after piece. */
  readonly triangles: Uint32Array;

  /** Kilograms of its own solids. */
  readonly mass: number;

  /** Id of its material. */
  readonly material: string;
}
export namespace ILaidSheet {
  /** One flat piece of a sheet. */
  export interface IPiece {
    /** Its plane. */
    readonly form: AutoMovieGeometrySheetMeshOperations.ISheetForm;

    /** Three point numbers for each of its triangles. */
    readonly triangles: Uint32Array;
  }
}
