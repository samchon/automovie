import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Directly triangulate a closed `AutoMovieGeometryLoftAssembly.ISketch`
 * (`start`, `rows`, `end`) into a closed, outward-wound, Euler-2 triangle mesh
 * without invoking octree dual contouring.
 *
 * Optionally inserts an intermediate ring on the `end` cap and applies a
 * per-vertex position modifier (used for premolar/molar occlusal fossae and
 * grooves).
 */
export function meshClosedLoftSketch(
  sketch: AutoMovieGeometryLoftAssembly.ISketch,
  options?: {
    /** Insert an intermediate ring at this fraction from the last row toward `end`. */
    readonly endCapRing?: number;
    /** Optional per-vertex transform applied to the final mm positions. */
    readonly transform?: (
      point: AutoMovieVector3Tuple,
      ring: number,
      totalRings: number,
    ) => AutoMovieVector3Tuple;
  },
): { readonly positions: Float64Array; readonly indices: Uint32Array } {
  const { start, end, rows } = sketch;
  if (start === undefined || end === undefined || rows.length === 0) {
    throw new RangeError("Closed loft sketch requires start, end, and at least one row.");
  }
  const cols: number = rows[0]!.length;
  if (cols < 3) {
    throw new RangeError("Closed loft sketch requires at least 3 columns per row.");
  }
  const allRows: AutoMovieVector3Tuple[][] = [];
  for (let r: number = 0; r < rows.length; ++r) {
    allRows.push(rows[r]!.map((p): AutoMovieVector3Tuple => [p[0], p[1], p[2]]));
  }
  if (options?.endCapRing !== undefined) {
    const t: number = options.endCapRing;
    const last: readonly AutoMovieVector3Tuple[] = allRows[allRows.length - 1]!;
    const capRow: AutoMovieVector3Tuple[] = new Array<AutoMovieVector3Tuple>(cols);
    for (let c: number = 0; c < cols; ++c) {
      const p = last[c]!;
      capRow[c] = [
        p[0] + t * (end[0] - p[0]),
        p[1] + t * (end[1] - p[1]),
        p[2] + t * (end[2] - p[2]),
      ];
    }
    allRows.push(capRow);
  }

  const ringCount: number = allRows.length;
  const vCount: number = 2 + ringCount * cols;
  const positions: Float64Array = new Float64Array(3 * vCount);
  const startPt: AutoMovieVector3Tuple = options?.transform
    ? options.transform([start[0], start[1], start[2]], -1, ringCount)
    : start;
  positions[0] = startPt[0];
  positions[1] = startPt[1];
  positions[2] = startPt[2];

  for (let r: number = 0; r < ringCount; ++r) {
    const row = allRows[r]!;
    for (let c: number = 0; c < cols; ++c) {
      const raw = row[c]!;
      const pt: AutoMovieVector3Tuple = options?.transform
        ? options.transform(raw, r, ringCount)
        : raw;
      const v: number = 1 + r * cols + c;
      positions[3 * v] = pt[0];
      positions[3 * v + 1] = pt[1];
      positions[3 * v + 2] = pt[2];
    }
  }

  const endIdx: number = 1 + ringCount * cols;
  const endPt: AutoMovieVector3Tuple = options?.transform
    ? options.transform([end[0], end[1], end[2]], ringCount, ringCount)
    : end;
  positions[3 * endIdx] = endPt[0];
  positions[3 * endIdx + 1] = endPt[1];
  positions[3 * endIdx + 2] = endPt[2];

  const triCount: number = 2 * cols + 2 * (ringCount - 1) * cols;
  const indices: Uint32Array = new Uint32Array(3 * triCount);
  let cursor: number = 0;

  // Start cap fan (vertex 0 -> row 0)
  for (let c: number = 0; c < cols; ++c) {
    const c1: number = (c + 1) % cols;
    indices[cursor++] = 0;
    indices[cursor++] = 1 + c1;
    indices[cursor++] = 1 + c;
  }

  // Body quads
  for (let r: number = 0; r < ringCount - 1; ++r) {
    const r0: number = 1 + r * cols;
    const r1: number = 1 + (r + 1) * cols;
    for (let c: number = 0; c < cols; ++c) {
      const c1: number = (c + 1) % cols;
      const a: number = r0 + c;
      const b: number = r0 + c1;
      const d: number = r1 + c;
      const e: number = r1 + c1;
      indices[cursor++] = a;
      indices[cursor++] = b;
      indices[cursor++] = e;
      indices[cursor++] = a;
      indices[cursor++] = e;
      indices[cursor++] = d;
    }
  }

  // End cap fan (last row -> endIdx)
  const lastBase: number = 1 + (ringCount - 1) * cols;
  for (let c: number = 0; c < cols; ++c) {
    const c1: number = (c + 1) % cols;
    indices[cursor++] = lastBase + c;
    indices[cursor++] = lastBase + c1;
    indices[cursor++] = endIdx;
  }

  // Verify outward signed volume; flip all triangles if inward.
  let vol6: number = 0;
  const ox: number = positions[0]!;
  const oy: number = positions[1]!;
  const oz: number = positions[2]!;
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const ax: number = positions[a]! - ox;
    const ay: number = positions[a + 1]! - oy;
    const az: number = positions[a + 2]! - oz;
    const bx: number = positions[b]! - ox;
    const by: number = positions[b + 1]! - oy;
    const bz: number = positions[b + 2]! - oz;
    const cx: number = positions[c]! - ox;
    const cy: number = positions[c + 1]! - oy;
    const cz: number = positions[c + 2]! - oz;
    vol6 +=
      ax * (by * cz - bz * cy) +
      ay * (bz * cx - bx * cz) +
      az * (bx * cy - by * cx);
  }
  if (vol6 < 0) {
    for (let i: number = 0; i < indices.length; i += 3) {
      const tmp: number = indices[i + 1]!;
      indices[i + 1] = indices[i + 2]!;
      indices[i + 2] = tmp;
    }
  }
  return { positions, indices };
}
