/** A validated scalar stream borrowed from an immutable generation. */
export interface IGltfStream {
  /** Offset in the logical binary buffer. */
  readonly offset: number;

  /** Component encoding. Raw bytes and unsigned byte indices share 5121. */
  readonly component: 5121 | 5123 | 5125 | 5126;

  /** Scalar values in destination order. */
  readonly values: ArrayLike<number>;
  /** Every position component is already representable in binary32. */
  readonly exactPositions?: boolean;
}
