import type { prepareHumanEyeRanges } from "../eye-rig/prepareHumanEyeRanges";

/** Rest skin triangles and the material chart of each vertex. */
export interface IHumanLashSurface {
  /** Rest positions, three per vertex, metres. */
  readonly positions: ArrayLike<number>;

  /** Triangles, three vertices each. */
  readonly indices: ArrayLike<number>;

  /** Shared index of the triangles that reach a height interval. */
  readonly ranges?: ReturnType<typeof prepareHumanEyeRanges>;


  /** Owner, station and angle per vertex. */
  readonly coordinates: ArrayLike<number>;

  /** Chart names addressed by the first coordinate. */
  readonly owners: readonly string[];
}
