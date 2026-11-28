/** A compact formation layout; individual members are derived slots. */
export type IAutoMovieFormationLayout =
  | IAutoMovieFormationLayout.ILine
  | IAutoMovieFormationLayout.IColumn
  | IAutoMovieFormationLayout.IWedge
  | IAutoMovieFormationLayout.IArc
  | IAutoMovieFormationLayout.IScatter;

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

  /** The `kind: "scatter"` variant of `IAutoMovieFormationLayout`. */
  export interface IScatter {
    /** Seeded scatter layout. */
    kind: "scatter";

    /** Finite scatter radius in meters, strictly above zero. */
    radius: number;

    /** Integer layout-specific seed from zero through `MAX_SAFE_INTEGER`. */
    seed: number;
  }

  /** The `kind: "line"` variant of `IAutoMovieFormationLayout`. */
  export interface ILine {
    /** Rectangular line enumerated across files before advancing a rank. */
    kind: "line";

    /** Integer ranks from 1 through count. */
    ranks: number;

    /** Integer files from 1 through count; ranks times files covers count. */
    files: number;

    /** Finite inter-slot spacing in meters, strictly above zero. */
    spacing: IAutoMovieFormationLayout.ILineSpacing;

    /**
     * How far a member may stand off its exact slot, in meters.
     *
     * Formed troops are dressed to a tolerance, not to a lattice, and that
     * tolerance is what makes a unit read as many people holding a line rather
     * than one figure repeated on a grid. Omit it, or leave both numbers at
     * zero, for exact geometry.
     *
     * Deviation is regenerated from the formation seed and slot index without a
     * stored per-member displacement. Complete placement additionally depends
     * on layout, heading, terrain and numeric implementation; seeded replay is
     * not an independently verified cross-host crowd-byte certificate.
     */
    dressing?: IAutoMovieFormationLayout.ILineDressing;
  }

  /** The `kind: "column"` variant of `IAutoMovieFormationLayout`. */
  export interface IColumn {
    /** March column enumerated through ranks before advancing a file. */
    kind: "column";

    /** Integer ranks from 1 through count. */
    ranks: number;

    /** Integer files from 1 through count; ranks times files covers count. */
    files: number;

    /** Finite inter-slot spacing in meters, strictly above zero. */
    spacing: IAutoMovieFormationLayout.IColumnSpacing;

    /**
     * How far a member may stand off its exact slot, in meters.
     *
     * Formed troops are dressed to a tolerance, not to a lattice, and that
     * tolerance is what makes a unit read as many people holding a line rather
     * than one figure repeated on a grid. Omit it, or leave both numbers at
     * zero, for exact geometry.
     *
     * Deviation is regenerated from the formation seed and slot index without a
     * stored per-member displacement. Complete placement additionally depends
     * on layout, heading, terrain and numeric implementation; seeded replay is
     * not an independently verified cross-host crowd-byte certificate.
     */
    dressing?: IAutoMovieFormationLayout.IColumnDressing;
  }

  /** The `kind: "wedge"` variant of `IAutoMovieFormationLayout`. */
  export interface IWedge {
    /**
     * Wedge with successive odd-width rows containing one, three, five and
     * further slots.
     */
    kind: "wedge";

    /** Integer rows from 1 through count; depth squared must cover count. */
    depth: number;

    /** Finite inter-slot spacing in meters, strictly above zero. */
    spacing: IAutoMovieFormationLayout.IWedgeSpacing;

    /**
     * How far a member may stand off its exact slot, in meters.
     *
     * Formed troops are dressed to a tolerance, not to a lattice, and that
     * tolerance is what makes a unit read as many people holding a line rather
     * than one figure repeated on a grid. Omit it, or leave both numbers at
     * zero, for exact geometry.
     *
     * Deviation is regenerated from the formation seed and slot index without a
     * stored per-member displacement. Complete placement additionally depends
     * on layout, heading, terrain and numeric implementation; seeded replay is
     * not an independently verified cross-host crowd-byte certificate.
     */
    dressing?: IAutoMovieFormationLayout.IWedgeDressing;
  }

  /** The `kind: "arc"` variant of `IAutoMovieFormationLayout`. */
  export interface IArc {
    /** Arc layout. */
    kind: "arc";

    /** Finite arc radius in meters, strictly above zero. */
    radius: number;

    /** Finite covered angle, strictly above zero and at most 360 degrees. */
    arcDegrees: number;

    /**
     * How far a member may stand off its exact slot, in meters.
     *
     * Formed troops are dressed to a tolerance, not to a lattice, and that
     * tolerance is what makes a unit read as many people holding a line rather
     * than one figure repeated on a grid. Omit it, or leave both numbers at
     * zero, for exact geometry.
     *
     * Deviation is regenerated from the formation seed and slot index without a
     * stored per-member displacement. Complete placement additionally depends
     * on layout, heading, terrain and numeric implementation; seeded replay is
     * not an independently verified cross-host crowd-byte certificate.
     */
    dressing?: IAutoMovieFormationLayout.IArcDressing;
  }
}
