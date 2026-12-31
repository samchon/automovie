import type { AutoMovieGeometrySheetMeshOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelYieldSheet,
  IAutoMovieRigLooseMatter,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A part of a model that was laid out as a sheet, in the frame of the root. */
export interface ILaidSheet {
  /** Id of the limp part. */
  readonly part: string;

  /** Ids of the parts that it is in the model. */
  readonly parts: readonly string[];

  /** Declared parts and carried parts, including those without a position. */
  readonly members: ReadonlySet<string>;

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

  /** Nearest points for carried loads and sites in root coordinates. */
  readonly carrying: ReturnType<typeof AutoMovieGeometrySheetMeshOperations.prepareCarryingPoints>;

  /** What holds it, in the order of the declaration. */
  readonly holds: readonly ILaidSheet.IHold[];

  /** Kilograms for each square metre, with what is spread over it. */
  readonly density: number;

  /** What lies on it, with the points that carry it. */
  readonly carries: readonly IAutoMovieRigLooseMatter.ICarried[];

  /** Id of its material. */
  readonly material: string;
}
export namespace ILaidSheet {
  /** One hold of a sheet. */
  export interface IHold {
    /** The link to which the points stay fast. */
    readonly link: string;

    /** Numbers of the points in it, rising. Two holds that meet share some. */
    readonly points: readonly number[];
  }

  /** One flat piece of a sheet. */
  export interface IPiece {
    /** Its plane. */
    readonly form: AutoMovieGeometrySheetMeshOperations.ISheetForm;

    /** Three point numbers for each of its triangles. */
    readonly triangles: Uint32Array;
  }
}
