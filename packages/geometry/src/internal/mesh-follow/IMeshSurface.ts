/** Admitted neutral triangle mesh in metres, with shared rows along joined edges. */
export interface IMeshSurface {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
}
