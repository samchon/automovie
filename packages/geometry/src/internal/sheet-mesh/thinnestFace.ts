import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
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
  const corners: readonly IAutoMovieVector3[] = Array.from(
    { length: count },
    (_, index: number): IAutoMovieVector3 => ({
      x: vertices[3 * index]!,
      y: vertices[3 * index + 1]!,
      z: vertices[3 * index + 2]!,
    }),
  );
  let best: IThinnestFace | null = null;
  for (let face: number = 0; face < faces.length; face += 4) {
    const normal: IAutoMovieVector3 = {
      x: faces[face]!,
      y: faces[face + 1]!,
      z: faces[face + 2]!,
    };
    const heights: readonly number[] = corners.map(
      (corner: IAutoMovieVector3): number =>
        AutoMovieGeometryVector3.dot(normal, corner),
    );
    const top: number = Math.max(...heights);
    const thickness: number = top - Math.min(...heights);
    if (best === null || thickness < best.thickness)
      best = { corners, normal, middle: top - thickness / 2, thickness };
  }
  return best;
}
