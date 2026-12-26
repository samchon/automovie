/**
 * Internal rank representation supporting dense matrices, direct row slices, and implicit
 * diagonal room bounds with sparse linear limits (avoiding O(D^2) diagonal materialization).
 */
export type IStructuredRank =
  | {
      readonly kind: "dense";
      readonly matrix: Float64Array;
      readonly lower: Float64Array;
      readonly upper: Float64Array;
      readonly weights: Float64Array | null;
    }
  | {
      readonly kind: "room";
      readonly lower: Float64Array;
      readonly upper: Float64Array;
      readonly lines: readonly (readonly (readonly [unknown: number, share: number])[])[];
    }
  | {
      readonly kind: "rows";
      /** Whether to damp this component's preference step about the stronger solution. */
      readonly damp?: (columns: readonly number[] | Int32Array, count: number) => boolean;
      readonly rows: readonly Float64Array[];
      readonly lower: Float64Array;
      readonly upper: Float64Array;
      readonly weights: Float64Array | null;
    };
