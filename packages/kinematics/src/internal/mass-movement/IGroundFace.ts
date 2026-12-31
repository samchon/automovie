import type { IAutoMovieVector3 } from "@automovie/interface";

/** A cached whole-ground triangle with its horizontal extent. */
export interface IGroundFace {
  readonly face: readonly IAutoMovieVector3[];
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}
