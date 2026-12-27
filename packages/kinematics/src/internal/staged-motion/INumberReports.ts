/** Tests of single numbers and of lengths in one part of a motion, each told at its own place. */
export interface INumberReports {
  /** A number that names one of `count` members, or none as -1 where that is allowed. */
  readonly point: (
    path: readonly (string | number)[],
    value: number,
    count: number,
    none?: boolean,
  ) => void;

  /** Several such numbers. */
  readonly points: (
    path: readonly (string | number)[],
    values: Int32Array,
    count: number,
  ) => void;

  /** A length that must be `count`. */
  readonly equal: (
    path: readonly (string | number)[],
    length: number,
    count: number,
  ) => void;

  /** Rows of two numbers each. */
  readonly paired: (
    path: readonly (string | number)[],
    rows: Float64Array,
  ) => void;
}
