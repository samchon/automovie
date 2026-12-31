import type { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

/**
 * The rows of all ranks and what is settled so far.
 *
 * Rows and the unknown vector are held in coordinates that are reflected as
 * rows are settled. The first `settled` of them are fixed for good, and a row
 * that was settled has no entry behind them.
 *
 * Single-column (diagonal) rows stay implicit (`rows[row] === null`, stored in `diagCol` and
 * `diagVal`) until first touched by active-set entry or an overlapping Householder reflection.
 */
export interface IRankedState {
  /** Counts the active-set iterations dispatched by this request. */
  readonly work?: IAutoMovieWorkObserver;

  /** Number of unknowns. */
  readonly size: number;

  /** Inverse square roots of the unknown weights, precomputed once per solve. */
  readonly invSqrtWeights: Float64Array;

  /** First row of each rank, and the number of all rows at the end. */
  readonly ends: Int32Array;

  /** The rows, scaled and in the reflected coordinates, or `null` while still an implicit single-column row. */
  readonly rows: (Float64Array | null)[];

  /** Column index of an implicit single-column row (`-1` for an all-zero row). */
  readonly diagCol: Int32Array;

  /** Scaled non-zero value of an implicit single-column row. */
  readonly diagVal: Float64Array;

  /** Unmaterialized, unsettled implicit single-column rows grouped by column in ascending row order. */
  readonly diagByCol: number[][];

  /** Materialized, unsettled row indices in ascending row order. */
  readonly denseRows: number[];

  /** First non-zero column of each row in reflected coordinates (`size` when all zero). */
  readonly rowFirst: Int32Array;

  /** Last non-zero column of each row in reflected coordinates (`-1` when all zero). */
  readonly rowLast: Int32Array;

  /** First non-zero column of each row in original coordinates (`size` when all zero). */
  readonly origFirst: Int32Array;

  /** Last non-zero column of each row in original coordinates (`-1` when all zero). */
  readonly origLast: Int32Array;

  /** Reusable right-hand side scratch buffer for active-set LDL solves. */
  readonly boundsScratch: Float64Array;

  /** Reusable sparse mirror column index scratch buffer for Householder settling. */
  readonly mirrorCols: Int32Array;

  /** Reusable sparse mirror value scratch buffer for Householder settling. */
  readonly mirrorVals: Float64Array;

  /** Least value of each scaled row, without the part that is settled. */
  readonly least: Float64Array;

  /** Greatest value of each scaled row, without the part that is settled. */
  readonly most: Float64Array;

  /** Squared length of each scaled row as it came. */
  readonly given: Float64Array;

  /** Factor that each row was multiplied by, the root of its weight included. */
  readonly factors: Float64Array;

  /** Factor of each rank without the weights of its rows. */
  readonly scales: Float64Array;

  /** Where each row stands: 0 free, 1 at a bound, 2 settled. */
  readonly status: Uint8Array;

  /** The bound of a row: -1 the least value, 1 the greatest. */
  readonly side: Int8Array;

  /** 1 for a row that never leaves its bound. */
  readonly held: Uint8Array;

  /** 1 for a row of the rank that is being served, which may be missed. */
  readonly soft: Uint8Array;

  /** Rows at a bound, in the order in which they entered the factors. */
  active: number[];

  /** Multiplier of each of them. */
  multipliers: number[];

  /** Factors of the products of these rows with each other, over the unknowns that are not settled. */
  readonly factor: AutoMovieGeometryDenseLinearAlgebraOperations.IIncrementalLdlFactor;

  /** The unknowns in the reflected coordinates. */
  readonly vector: Float64Array;

  /** How many of them are fixed for good. */
  settled: number;

  /** Row that fixed each of them. */
  readonly columns: number[];

  /** The orthogonal reflections and swaps in their order. */
  readonly reflections: (
    | { readonly kind: "flip"; readonly at: number }
    | {
        readonly kind: "swap";
        readonly at: number;
        readonly col: number;
        readonly sign: number;
      }
    | {
        readonly kind: "householder";
        readonly cols: Int32Array;
        readonly values: Float64Array;
        readonly factor: number;
      }
  )[];

  /** By how much each scaled row is missed. */
  readonly misses: Float64Array;

  /** What each row at a bound costs a weaker rank, in the units of the caller. */
  readonly pressures: Float64Array;

  /** Changes of the rows at a bound that were made. */
  changes: number;

  /** Greatest number of such changes. */
  limit: number;

  /** Greatest number of proximal softening-removal rounds for one rank. */
  readonly exactRounds: number;

  /** Relative squared step below which proximal rounds stop. */
  readonly exactStep: number;

  /** Scaled softening residual below which proximal rounds stop. */
  readonly exact: number;

  /** The same residual as a miss in the units that the rows had when they came. */
  readonly miss: number;

  /** Least squared-distance progress in least-distance programming. */
  readonly progress: number;
}
