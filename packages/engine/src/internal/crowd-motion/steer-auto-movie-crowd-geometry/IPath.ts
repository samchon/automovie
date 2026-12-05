import type { IPathSegment as ISteerAutoMovieCrowdGeometryPathSegment } from "./IPathSegment";

/**
 * An agent's goal polyline baked into ordered segments.
 */
export interface IPath {
  segments: readonly ISteerAutoMovieCrowdGeometryPathSegment[];
  stretches: readonly ISteerAutoMovieCrowdGeometryPathSegment[];
  locate: (s: number) => number;
  length: number;
}
