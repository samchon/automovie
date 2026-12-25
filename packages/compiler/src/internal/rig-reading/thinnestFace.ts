import {
  AutoMovieGeometrySeparationOperations as Separation,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Find the two planes along a face of a box or a hull that enclose it most closely.
 *
 * A convex polytope is thinnest across one of its faces, or between two edges. The last
 * case is a body like a tetrahedron, whose measure across a face is a little more than its least one.
 *
 * @returns `null` for a round solid and for one without a face.
 */
export function thinnestFace(solid: IAutoMovieRigSolid): IThinnest | null {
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
  let best: IThinnest | null = null;
  for (let face: number = 0; face < faces.length; face += 4) {
    const normal: IAutoMovieVector3 = {
      x: faces[face]!,
      y: faces[face + 1]!,
      z: faces[face + 2]!,
    };
    const heights: readonly number[] = corners.map((corner) =>
      AutoMovieGeometryVector3.dot(normal, corner));
    const top: number = Math.max(...heights);
    const thickness: number = top - Math.min(...heights);
    if (best === null || thickness < best.thickness)
      best = { corners, normal, middle: top - thickness / 2, thickness };
  }
  return best;
}

/** A solid between two planes. */
interface IThinnest {
  /** All corners of the solid, in the frame in which it is placed. */
  readonly corners: readonly IAutoMovieVector3[];

  /** Unit direction across the planes. */
  readonly normal: IAutoMovieVector3;

  /** How far the plane in the middle lies from the origin along the normal, metres. */
  readonly middle: number;

  /** Metres from one plane to the other. */
  readonly thickness: number;
}
