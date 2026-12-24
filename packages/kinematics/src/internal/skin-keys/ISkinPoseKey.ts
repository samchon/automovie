import type { IAutoMovieSkinSurface } from "@automovie/interface";

/** A key of one interval without a jump. */
export interface ISkinPoseKey {
  /** The step at which it stands, or a share of the way to the next one. */
  readonly pose: number;

  /** The surface there, shaded. */
  readonly value: IAutoMovieSkinSurface;
}
