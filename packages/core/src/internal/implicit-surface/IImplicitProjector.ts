import type { AutoMovieCoreImplicitSkinning } from "../../skinning/AutoMovieCoreImplicitSkinning";

/** Mutable carry, overlapping regions and crease projection for a pose. */
export interface IImplicitProjector {
  place(
    posed: Parameters<AutoMovieCoreImplicitSkinning.IProjectContact>[0],
  ): boolean;
  readonly needed: readonly number[];
  project(
    positions: ArrayLike<number>,
  ): AutoMovieCoreImplicitSkinning.IProjection;
}
