import { createHullSegmentWorkspace } from "../convex-hull/physical-hull/hullSegment/createHullSegmentWorkspace";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";

/** Create buffers large enough for any pair of the given cores. */
export function createSeparationWorkspace(cores: readonly ISeparationCore[]): ISeparationWorkspace {
  const edges: number = cores.reduce((most, core) => Math.max(most, core.edges.length), 0);
  const faces: number = cores.reduce((most, core) => Math.max(most, core.faces.length), 0);
  const corners: number = cores.reduce((most, core) => Math.max(most, core.count), 2);
  // A side of a polygon adds one corner to a convex polygon it cuts, and two
  // where rounding dents the polygon.
  const polygon = (): Float64Array => new Float64Array(6 * corners);
  return {
    simplex: createHullSegmentWorkspace(),
    relative: new Float64Array(12),
    axis: new Float64Array(6),
    shares: new Float64Array(2),
    edges: [new Float64Array(edges), new Float64Array(edges)],
    behind: [new Float64Array(faces), new Float64Array(faces)],
    found: new Float64Array(7),
    polygons: [polygon(), polygon(), polygon()],
  };
}
