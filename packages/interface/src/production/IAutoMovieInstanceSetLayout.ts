import type { IAutoMovieHeightRule } from "../geometry/IAutoMovieHeightRule";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieExplicitInstanceTransform } from "./IAutoMovieExplicitInstanceTransform";

/** Compact deterministic placement law for a general instance set. */
export type IAutoMovieInstanceSetLayout =
  | IAutoMovieInstanceSetLayout.IGrid
  | IAutoMovieInstanceSetLayout.IScatter
  | IAutoMovieInstanceSetLayout.IAlongRoute
  | IAutoMovieInstanceSetLayout.ILattice
  | IAutoMovieInstanceSetLayout.IExplicit;

/** Named shapes of `IAutoMovieInstanceSetLayout`. */
export namespace IAutoMovieInstanceSetLayout {
  /**
   * The `spacing` of the `kind: "grid"` variant of
   * `IAutoMovieInstanceSetLayout`.
   */
  export interface IGridSpacing {
    /** Distance between adjacent local-X columns. */
    x: number;

    /** Distance between adjacent local-Z rows. */
    z: number;
  }

  /** The `kind: "scatter"` variant of `IAutoMovieInstanceSetLayout`. */
  export interface IScatter {
    /** Uniform seeded disk scatter. */
    kind: "scatter";

    /** Positive disk radius in meters. */
    radius: number;

    /**
     * Optional world Y law for a terrain disk. Scatter reads this law at the
     * resolved XZ, then adds the anchor Y as an offset. Omission preserves the
     * level disk at the anchor height. World authors admit the complete disk
     * against holes and exclusions before supplying this rule.
     */
    ground?: IAutoMovieHeightRule;
  }

  /** The `kind: "along-route"` variant of `IAutoMovieInstanceSetLayout`. */
  export interface IAlongRoute {
    /** Seeded placement along one named world route. */
    kind: "along-route";

    /** Existing route id. */
    route: string;

    /**
     * Finite non-negative maximum lateral offset from the route centerline in
     * meters.
     */
    lateralJitter: number;
  }

  /** The `kind: "lattice"` variant of `IAutoMovieInstanceSetLayout`. */
  export interface ILattice {
    /** Three-dimensional rectangular lattice. */
    kind: "lattice";

    /** Positive integer rows along local Z. */
    rows: number;

    /** Positive integer columns along local X. */
    columns: number;

    /** Positive integer layers along local Y. */
    layers: number;

    /** Positive center-to-center spacing in meters. */
    spacing: IAutoMovieVector3;
  }

  /** The `kind: "explicit"` variant of `IAutoMovieInstanceSetLayout`. */
  export interface IExplicit {
    /**
     * Source-authored local transform block, placed under the set heading and
     * anchor.
     */
    kind: "explicit";

    /** One exact entry per declared slot, in stable slot order. */
    transforms: IAutoMovieExplicitInstanceTransform[];
  }

  /** The `kind: "grid"` variant of `IAutoMovieInstanceSetLayout`. */
  export interface IGrid {
    /** Rectangular grid. */
    kind: "grid";

    /** Positive integer rows. */
    rows: number;

    /** Positive integer columns; rows times columns must cover count. */
    columns: number;

    /** Positive center-to-center spacing in meters. */
    spacing: IAutoMovieInstanceSetLayout.IGridSpacing;
  }
}
