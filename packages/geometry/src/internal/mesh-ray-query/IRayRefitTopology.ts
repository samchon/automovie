import type { AutoMovieGeometrySpatialSearchOperations } from "../../operations/AutoMovieGeometrySpatialSearchOperations";
type IRayHierarchy = AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;

/** Shared connectivity without the initial pose's bounds or coordinates. */
export interface IRayRefitTopology extends Pick<
  IRayHierarchy, "leftChild" | "rightChild" | "first" | "span" | "order"
> {
  /** Original vertex for each compact vertex. */
  sources: Uint32Array;
  /** Compact vertices in original triangle order. */
  indices: Uint32Array;
}
