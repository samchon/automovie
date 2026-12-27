import type { prepareHumanEyeRanges } from "../eye-rig/prepareHumanEyeRanges";

/** Read-through neutral arrays. Decoded archive views stay unboxed. */
export interface IHumanBrowSurface {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;

  /** Shared index of the triangles that reach a height interval. */
  readonly ranges?: ReturnType<typeof prepareHumanEyeRanges>;

  readonly coordinates: ArrayLike<number>;
  readonly owners: readonly string[];
}
