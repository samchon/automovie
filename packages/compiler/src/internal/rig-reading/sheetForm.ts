import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
  AutoMovieGeometrySeparationOperations as Separation,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISheetForm } from "./ISheetForm";

/**
 * Take a convex solid as a sheet between the two planes that enclose it most closely.
 *
 * A convex polytope is thinnest across one of its faces, or between two edges. The last
 * case is a body like a tetrahedron and no sheet, so only the faces are compared.
 *
 * `null` for a round solid and for a first thread that runs through the sheet instead of
 * in it.
 *
 * @param thread Unit direction of the first thread in the frame of the link.
 */
export function sheetForm(
  solid: IAutoMovieRigSolid,
  thread: IAutoMovieVector3,
): ISheetForm | null {
  if (solid.kind !== "box" && solid.kind !== "hull") return null;
  const { count, vertices, faces } = Separation.prepareSeparationCore(solid);
  const corners: readonly IAutoMovieVector3[] = Array.from(
    { length: count },
    (_, index): IAutoMovieVector3 => ({
      x: vertices[3 * index]!,
      y: vertices[3 * index + 1]!,
      z: vertices[3 * index + 2]!,
    }),
  );
  let thickness: number = Infinity;
  let normal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  let middle: number = 0;
  for (let face: number = 0; face < faces.length; face += 4) {
    const out: IAutoMovieVector3 = {
      x: faces[face]!,
      y: faces[face + 1]!,
      z: faces[face + 2]!,
    };
    const heights: readonly number[] = corners.map((corner) =>
      AutoMovieGeometryVector3.dot(out, corner),
    );
    const top: number = Math.max(...heights);
    const width: number = top - Math.min(...heights);
    if (width >= thickness) continue;
    thickness = width;
    normal = out;
    middle = top - width / 2;
  }
  const flat: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    thread,
    AutoMovieGeometryVector3.scale(
      normal,
      AutoMovieGeometryVector3.dot(normal, thread),
    ),
  );
  if (
    thickness === Infinity ||
    AutoMovieGeometryVector3.length(flat) < Math.SQRT1_2
  )
    return null;
  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(flat);
  const across: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
    along,
    normal,
  );
  const outline: readonly IAutoMovieVector3[] = AutoMovieGeometryMath.prepareConvexHull2D()(
    corners.map((corner) => ({
      x: AutoMovieGeometryVector3.dot(along, corner),
      y: 0,
      z: AutoMovieGeometryVector3.dot(across, corner),
    })),
  );
  const area: number = Math.abs(outline.reduce((sum, a, index) => {
    const b: IAutoMovieVector3 = outline[(index + 1) % outline.length]!;
    return sum + a.x * b.z - a.z * b.x;
  }, 0)) / 2;
  return {
    origin: AutoMovieGeometryVector3.scale(normal, middle),
    along,
    across,
    outline,
    thickness,
    area,
  };
}
