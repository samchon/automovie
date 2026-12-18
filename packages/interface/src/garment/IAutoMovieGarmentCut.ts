import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieGarmentClosure } from "./IAutoMovieGarmentClosure";
import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";
import type { IAutoMovieGarmentPattern } from "./IAutoMovieGarmentPattern";
import type { IAutoMovieGarmentSeam } from "./IAutoMovieGarmentSeam";
import type { IAutoMovieGarmentTopology } from "./IAutoMovieGarmentTopology";

/** A garment cut from its declaration, independent of any wearer, in metres. */
export interface IAutoMovieGarmentCut {
  readonly name: string;

  /** The solved and sampled stitch loops. */
  readonly pattern: IAutoMovieGarmentPattern;

  /** One outline per panel, in the same order. */
  readonly outlines: readonly IAutoMovieGarmentCut.IOutline[];

  /** Value of each figure and each unknown. */
  readonly solution: Readonly<Record<string, number>>;

  /** The declared seams. The sewn surface also lists a stitch for each dart. */
  readonly seams: readonly IAutoMovieGarmentSeam[];

  readonly closures: readonly IAutoMovieGarmentClosure[];

  /** Areal density in kg/m², or `null` for pieces that are never sewn. */
  readonly density: number | null;

  /** The sewn mid-surface, or `null` without a density. */
  readonly topology: IAutoMovieGarmentTopology | null;

  readonly holds: readonly IAutoMovieGarmentDeclaration.IHold[];

  /** Start of each panel by its id, for those that declare one. */
  readonly placements: Readonly<
    Record<string, IAutoMovieGarmentCut.IPlacement>
  >;
}
export namespace IAutoMovieGarmentCut {
  /** A declared start with its pivot in the panel's final chart. */
  export interface IPlacement {
    readonly pivot: IAutoMovieVector2;

    /** The pivot's place relative to the centre of the held opening. */
    readonly translation: IAutoMovieVector3;

    /** Degrees about the garment's `Y` axis, then about its `Z` axis. */
    readonly turn: { readonly y: number; readonly z: number };
  }

  /** The line a panel is cut along. */
  export interface IOutline {
    readonly panel: string;

    /** Counterclockwise cut line. */
    readonly points: readonly IAutoMovieVector2[];

    /** Area inside the stitch line in m². */
    readonly grossArea: number;

    /** Area inside the cut line in m². */
    readonly cutArea: number;
  }
}
