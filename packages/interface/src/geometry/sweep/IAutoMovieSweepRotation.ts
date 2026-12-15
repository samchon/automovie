/** Caller-managed numeric destinations for packed quaternion operations. */
export namespace IAutoMovieSweepRotation {
  /**
   * Caller-owned four-component quaternion product destination beginning at a
   * scalar offset.
   *
   * Input and output may share the same storage.
   */
  export interface IMultiplyOut {
    /** Product component; `x, y, z, w` from the offset. */
    [index: number]: number;
  }

  /**
   * Writable four-component quaternion storage normalized in place at the
   * supplied offset.
   */
  export interface INormalizeQ {
    /** Quaternion component; `x, y, z, w` from the offset. */
    [index: number]: number;
  }

  /** Caller-owned x, y, z, w destination for a unit quaternion conjugate. */
  export interface IConjugateOut {
    /** Conjugate component; `x, y, z, w` from the offset. */
    [index: number]: number;
  }

  /**
   * Caller-owned four-component rotation destination for an orthonormal
   * right-handed basis.
   */
  export interface IFromBasisOut {
    /** Rotation component; `x, y, z, w` from the offset. */
    [index: number]: number;
  }

  /**
   * Caller-owned three-component XYZ destination for one quaternion-rotated
   * vector.
   *
   * Supply three writable consecutive scalar positions beginning at the
   * operation's offset.
   */
  export interface IRotateOut {
    /** Rotated vector component; `x, y, z` from the offset. */
    [index: number]: number;
  }

  /**
   * Caller-owned four-component destination for shortest-arc quaternion
   * interpolation.
   *
   * The kernel evaluates the supplied parameter directly, including
   * extrapolation.
   */
  export interface ISlerpOut {
    /** Interpolated component; `x, y, z, w` from the offset. */
    [index: number]: number;
  }
}
