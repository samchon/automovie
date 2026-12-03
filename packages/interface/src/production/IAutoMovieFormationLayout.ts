import type { IAutoMovieFormationLayoutArc } from "./IAutoMovieFormationLayoutArc";
import type { IAutoMovieFormationLayoutColumn } from "./IAutoMovieFormationLayoutColumn";
import type { IAutoMovieFormationLayoutLine } from "./IAutoMovieFormationLayoutLine";
import type { IAutoMovieFormationLayoutScatter } from "./IAutoMovieFormationLayoutScatter";
import type { IAutoMovieFormationLayoutWedge } from "./IAutoMovieFormationLayoutWedge";

/** A compact formation layout; individual members are derived slots. */
export type IAutoMovieFormationLayout =
  | IAutoMovieFormationLayoutLine
  | IAutoMovieFormationLayoutColumn
  | IAutoMovieFormationLayoutWedge
  | IAutoMovieFormationLayoutArc
  | IAutoMovieFormationLayoutScatter;

/** Named shapes of `IAutoMovieFormationLayout`. */
export namespace IAutoMovieFormationLayout {
  /** The `spacing` of the `kind: "line"` variant of `IAutoMovieFormationLayout`. */
  export interface ILineSpacing {
    /** Left-to-right spacing between files. */
    lateral: number;

    /** Front-to-back spacing between ranks. */
    depth: number;
  }

  /**
   * The `dressing` of the `kind: "line"` variant of
   * `IAutoMovieFormationLayout`.
   */
  export interface ILineDressing {
    /** Maximum left-to-right deviation in meters, zero or above. */
    lateral: number;

    /** Maximum front-to-back deviation in meters, zero or above. */
    depth: number;
  }

  /**
   * The `spacing` of the `kind: "column"` variant of
   * `IAutoMovieFormationLayout`.
   */
  export interface IColumnSpacing {
    /** Left-to-right spacing between files. */
    lateral: number;

    /** Front-to-back spacing between ranks. */
    depth: number;
  }

  /**
   * The `dressing` of the `kind: "column"` variant of
   * `IAutoMovieFormationLayout`.
   */
  export interface IColumnDressing {
    /** Maximum left-to-right deviation in meters, zero or above. */
    lateral: number;

    /** Maximum front-to-back deviation in meters, zero or above. */
    depth: number;
  }

  /**
   * The `spacing` of the `kind: "wedge"` variant of
   * `IAutoMovieFormationLayout`.
   */
  export interface IWedgeSpacing {
    /** Left-to-right spacing between members in one row. */
    lateral: number;

    /** Front-to-back spacing between rows. */
    depth: number;
  }

  /**
   * The `dressing` of the `kind: "wedge"` variant of
   * `IAutoMovieFormationLayout`.
   */
  export interface IWedgeDressing {
    /** Maximum left-to-right deviation in meters, zero or above. */
    lateral: number;

    /** Maximum front-to-back deviation in meters, zero or above. */
    depth: number;
  }

  /** The `dressing` of the `kind: "arc"` variant of `IAutoMovieFormationLayout`. */
  export interface IArcDressing {
    /** Maximum left-to-right deviation in meters, zero or above. */
    lateral: number;

    /** Maximum front-to-back deviation in meters, zero or above. */
    depth: number;
  }
}
