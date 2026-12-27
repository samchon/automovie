/** Factors `P A Pᵀ = L D Lᵀ` of one sparse symmetric matrix, for any number of loads. */
export interface ISparseLdl {
  /** Row of the matrix that stands at each place of the factor. */
  readonly order: Int32Array;
  /** First entry of each column of `L`, with the count of entries last. */
  readonly starts: Int32Array;
  /** Place of each entry below the diagonal of `L`. */
  readonly rows: Int32Array;
  readonly values: Float64Array;
  /** One over each entry of `D`. */
  readonly inverses: Float64Array;
}
