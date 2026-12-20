import type { IShortestPathEntry as internalIShortestPathEntry } from "../internal/shortest-path/IShortestPathEntry";
import { searchShortestPaths as internalSearchShortestPaths } from "../internal/shortest-path/searchShortestPaths";

/** Shared shortest path operations. */
export namespace AutoMovieGeometryShortestPathOperations {
  export type IShortestPathEntry = internalIShortestPathEntry;
  export const searchShortestPaths = internalSearchShortestPaths;
}
