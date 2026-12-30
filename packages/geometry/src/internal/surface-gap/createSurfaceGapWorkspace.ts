import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapTriangle } from "./ISurfaceGapTriangle";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { SURFACE_GAP_LEAF } from "./SURFACE_GAP_LEAF";
import { createSurfaceGap } from "./createSurfaceGap";
import { createSurfaceGapTriangle } from "./createSurfaceGapTriangle";

/** Create buffers for every pair of the given surfaces. */
export function createSurfaceGapWorkspace(
  bodies: readonly ISurfaceGapBody[],
): ISurfaceGapWorkspace {
  const translationErrors: [Float64Array, Float64Array] = [new Float64Array(3), new Float64Array(3)];
  const triangles: readonly ISurfaceGapTriangle[] = Array.from(
    { length: 1 + SURFACE_GAP_LEAF },
    (_, i) => {
      const triangle = createSurfaceGapTriangle();
      triangle.translationError = translationErrors[i === 0 ? 0 : 1];
      return triangle;
    },
  );
  return {
    separation: createSeparationWorkspace([
      ...triangles,
      ...bodies.flatMap(({ cores }): readonly ISeparationCore[] => cores ?? []),
    ]),
    triangles,
    translationErrors,
    placed: new Float64Array(14),
    relative: new Float64Array(12),
    floors: [0, 0],
    mode: "nearest",
    limit: 0,
    enough: 0,
    course: new Float64Array(3),
    clear: 0,
    ahead: 0,
    still: 0,
    carried: new Float64Array(14),
    trial: createSeparation(),
    best: createSeparation(),
    staged: createSurfaceGap(),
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
