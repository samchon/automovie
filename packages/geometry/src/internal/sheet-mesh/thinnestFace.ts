import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import type { IThinnestFace } from "./IThinnestFace";

/**
 * Find the two parallel planes along a face of a box or hull that enclose it most closely.
 *
 * A convex polytope is thinnest across one of its faces, or between two edges (for example a
 * tetrahedron, whose measure across a face slightly exceeds its minimum width).
 *
 * @returns `null` for a round solid or a solid without faces.
 */
export function thinnestFace(solid: IAutoMovieRigSolid): IThinnestFace | null {
  if (solid.kind !== "box" && solid.kind !== "hull") return null;
  const { count, vertices, faces } = prepareSeparationCore(solid);
  if (count === 0 || faces.length === 0) return null;
  let bestThickness: number = Infinity;
  let bestMiddle: number = 0;
  let bestNormal: IAutoMovieVector3 | null = null;
  for (let face: number = 0; face < faces.length; face += 4) {
    const nx: number = faces[face]!;
    const ny: number = faces[face + 1]!;
    const nz: number = faces[face + 2]!;
    let minH: number = Infinity;
    let maxH: number = -Infinity;
    for (let i: number = 0; i < count; ++i) {
      const h: number =
        nx * vertices[3 * i]! +
        ny * vertices[3 * i + 1]! +
        nz * vertices[3 * i + 2]!;
      if (h < minH) minH = h;
      if (h > maxH) maxH = h;
    }
    const thickness: number = maxH - minH;
    if (bestNormal === null || thickness < bestThickness) {
      bestThickness = thickness;
      bestMiddle = maxH - thickness / 2;
      bestNormal = { x: nx, y: ny, z: nz };
    }
  }
  if (bestNormal === null) return null;
  const corners: readonly IAutoMovieVector3[] = Array.from(
    { length: count },
    (_, index: number): IAutoMovieVector3 => ({
      x: vertices[3 * index]!,
      y: vertices[3 * index + 1]!,
      z: vertices[3 * index + 2]!,
    }),
  );
  return {
    corners,
    normal: bestNormal,
    middle: bestMiddle,
    thickness: bestThickness,
  };
}
