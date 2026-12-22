/**
 * Procedural row-by-column vertex-index grid spanning one lip surface along
 * oral quad loops (row-major `row * cols + col`).
 */
export interface IHumanLipContactGrid {
  /** Number of contour rows across the lip vermilion/mucosa band. */
  readonly rows: number;

  /** Number of columns running from left commissure to right commissure. */
  readonly cols: number;

  /** Length `rows * cols` master mesh vertex indices, row-major. */
  readonly indices: Uint32Array | Int32Array;
}

export namespace IHumanLipContactGrid {
  /**
   * Inputs for bidirectional column-peak point-to-plane lip contact evaluation.
   *
   * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
   * `gnm/prediction/fitter/losses/sticky_lips.py:114-243,373-439` and
   * `gnm/prediction/fitter/math.py:264-320`.
   */
  export interface IInput {
    /** Length `3 * V` vertex positions in metres. */
    readonly vertices: Float64Array | Float32Array;

    /** Length `3 * T` triangle vertex indices for angle-weighted normals. */
    readonly triangles: Int32Array | Uint32Array | Uint16Array;

    /** Procedural upper lip `(Hu x Wu)` vertex-index grid. */
    readonly upper: IHumanLipContactGrid;

    /** Procedural lower lip `(Hl x Wl)` vertex-index grid. */
    readonly lower: IHumanLipContactGrid;

    /**
     * Flat-top cosine ramp upper threshold in metres. Defaults to `0.0015` (1.5 mm)
     * matching `google/GNM@786bc242b0c3` `sticky_lips.py`.
     */
    readonly gapSizeM?: number;

    /**
     * Optional precomputed length `3 * V` unit vertex normals. When omitted,
     * computed via chord-arcsin angle-weighted vertex normals.
     */
    readonly normals?: Float64Array;
  }

  /** Bidirectional column-peak correspondence and signed point-to-plane gap. */
  export interface IColumn {
    /** Source column ordinal in `[0, cols)`. */
    readonly column: number;

    /** Selected row ordinal on the source column achieving minimum partner distance. */
    readonly peakRow: number;

    /** Master vertex index of the selected source peak. */
    readonly peakVertex: number;

    /** Row ordinal of the closest partner lip vertex. */
    readonly partnerRow: number;

    /** Column ordinal of the closest partner lip vertex. */
    readonly partnerColumn: number;

    /** Master vertex index of the closest partner lip vertex. */
    readonly partnerVertex: number;

    /** Signed point-to-plane gap `(p_peak - p_partner) . n_partner` in metres. */
    readonly signedGapM: number;

    /** Value of the C1 flat-top cosine ramp in `[0, 1]`. */
    readonly rampValue: number;
  }

  /** Evaluated bidirectional lip-contact field across upper and lower columns. */
  export interface IResult {
    /** One column-peak reading per upper lip column. */
    readonly upperColumns: readonly IColumn[];

    /** One column-peak reading per lower lip column. */
    readonly lowerColumns: readonly IColumn[];

    /** Maximum signed point-to-plane gap across all evaluated columns, in metres. */
    readonly maxSignedGapM: number;

    /** Minimum signed point-to-plane gap across all evaluated columns, in metres. */
    readonly minSignedGapM: number;

    /** Arithmetic mean of the C1 cosine ramp across all upper and lower columns. */
    readonly meanRamp: number;

    /** Count of evaluated columns with negative signed gap (interpenetration). */
    readonly penetrationCount: number;
  }
}
