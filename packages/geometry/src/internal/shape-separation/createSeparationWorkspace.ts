import { createHullSegmentWorkspace } from "../convex-hull/physical-hull/hullSegment/createHullSegmentWorkspace";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { SEPARATION_CUTS } from "./SEPARATION_CUTS";
import { SEPARATION_RIM } from "./SEPARATION_RIM";

/** Create buffers large enough for any pair of the given cores. */
export function createSeparationWorkspace(
  given: readonly ISeparationCore[],
): ISeparationWorkspace {
  const cores: readonly ISeparationCore[] = given.flatMap((core) =>
    core.disc === null ? [core] : [core, core.disc.outer],
  );
  const edges: number = cores.reduce(
    (most, core) => Math.max(most, core.edges.length),
    0,
  );
  const faces: number = cores.reduce(
    (most, core) => Math.max(most, core.faces.length),
    0,
  );
  const corners: number = cores.reduce(
    (most, core) =>
      Math.max(
        most,
        core.count,
        core.disc === null ? 0 : SEPARATION_RIM.length / 2,
      ),
    2,
  );
  // A side of a polygon adds one corner to a convex polygon it cuts, and two
  // where rounding dents the polygon.
  const polygon = (): Float64Array => new Float64Array(6 * corners);
  return {
    certified: false,
    under: 0,
    over: 0,
    several: false,
    sphere: { near: 0, far: 0, distance: 0 },
    simplex: createHullSegmentWorkspace(),
    relative: new Float64Array(12),
    rebased: new Float64Array(14),
    axis: new Float64Array(6),
    shares: new Float64Array(2),
    edges: [new Float64Array(edges), new Float64Array(edges)],
    behind: [new Float64Array(faces), new Float64Array(faces)],
    found: new Float64Array(10),
    polygons: [polygon(), polygon(), polygon()],
    shared: new Float64Array(2),
    ways: [],
    tilt: new Float64Array(3),
    corner: new Float64Array(3),
    cuts: new Float64Array(3 * SEPARATION_CUTS),
    model: new Float64Array(3 * SEPARATION_CUTS),
  };
}
