import type { ISurfaceGapTriangle } from "./ISurfaceGapTriangle";

/** Create the record of a triangle, with both of its sides as faces. */
export function createSurfaceGapTriangle(): ISurfaceGapTriangle {
  return {
    count: 3,
    vertices: new Float64Array(9),
    faces: new Float64Array(8),
    starts: Int32Array.of(0, 3, 6),
    loops: Int32Array.of(0, 1, 2, 0, 2, 1),
    edges: new Float64Array(45),
    sides: Int32Array.of(0, 1, 0, 1, 0, 1),
    radius: 0,
    disc: null,
    centre: new Float64Array(3),
    reach: 0,
    axis: new Float64Array(6),
    girth: 0,
    tolerance: 0,
  };
}
