import type { IPathSegment } from "./IPathSegment";

/**
 * An agent's goal polyline baked into ordered segments.
 */
export interface IPath {
  segments: readonly IPathSegment[];
  stretches: readonly IPathSegment[];
  locate: (s: number) => number;
  length: number;
}
