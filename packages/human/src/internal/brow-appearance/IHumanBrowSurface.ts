/** Read-through neutral arrays. Decoded archive views stay unboxed. */
export interface IHumanBrowSurface {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
  readonly coordinates: ArrayLike<number>;
  readonly owners: readonly string[];
}
