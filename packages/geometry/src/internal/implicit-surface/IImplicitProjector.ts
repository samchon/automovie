import type { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";

/** Mutable carry, overlapping regions and crease projection for a pose. */
export interface IImplicitProjector {
  place(
    posed: Parameters<AutoMovieGeometryImplicitSkinning.IProjectContact>[0],
  ): boolean;
  readonly needed: readonly number[];
  project(
    positions: ArrayLike<number>,
  ): AutoMovieGeometryImplicitSkinning.IProjection;
}
