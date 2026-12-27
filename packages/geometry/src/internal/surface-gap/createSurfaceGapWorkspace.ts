import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapTriangle } from "./ISurfaceGapTriangle";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { createSurfaceGapTriangle } from "./createSurfaceGapTriangle";

/** Create buffers for every pair of the given surfaces. */
export function createSurfaceGapWorkspace(
  bodies: readonly ISurfaceGapBody[],
): ISurfaceGapWorkspace {
  const triangles: readonly [ISurfaceGapTriangle, ISurfaceGapTriangle] = [
    createSurfaceGapTriangle(),
    createSurfaceGapTriangle(),
  ];
  return {
    separation: createSeparationWorkspace([
      ...triangles,
      ...bodies.flatMap(({ cores }): readonly ISeparationCore[] => cores ?? []),
    ]),
    triangles,
    placed: new Float64Array(14),
    relative: new Float64Array(12),
    floors: [0, 0],
    mode: "nearest",
    limit: 0,
    enough: 0,
    trial: createSeparation(),
    best: createSeparation(),
    sum: new Float64Array(4),
    dimension: 0,
    spots: [],
    several: false,
    exits: [],
    point: new Float64Array(3),
    way: new Float64Array(3),
    shifts: [new Float64Array(3), new Float64Array(3), new Float64Array(3)],
    planes: new Float64Array(12),
    asked: new Float64Array(3),
  };
}
