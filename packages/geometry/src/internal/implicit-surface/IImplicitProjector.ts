import type { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";

/** Mutable carry, overlapping regions and crease projection for a pose. */
export interface IImplicitProjector {
  place(
    posed: Parameters<AutoMovieGeometryImplicitSkinning.IProjectContact>[0],
  ): boolean;
  readonly needed: readonly number[];
  /**
   * Visit each nonzero Newton shift in region order. Distances and the
   * geometric budget are in metres. Partner indices are borrowed until
   * the next projection on this instance.
   */
  forEachShift(
    positions: ArrayLike<number>,
    visit: (
      vertex: number,
      dx: number,
      dy: number,
      dz: number,
      region: number,
      budget: number,
      partners: readonly number[],
    ) => void,
  ): void;
  project(
    positions: ArrayLike<number>,
  ): AutoMovieGeometryImplicitSkinning.IProjection;
}
