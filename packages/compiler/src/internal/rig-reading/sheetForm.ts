import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISheetForm } from "./ISheetForm";
import { thinnestFace } from "./thinnestFace";

/**
 * Take a convex solid as a sheet between the two planes that enclose it most closely (`thinnestFace`).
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
  const thinnest = thinnestFace(solid);
  if (thinnest === null) return null;
  const { corners, normal, middle, thickness } = thinnest;
  const flat: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    thread,
    AutoMovieGeometryVector3.scale(
      normal,
      AutoMovieGeometryVector3.dot(normal, thread),
    ),
  );
  if (AutoMovieGeometryVector3.length(flat) < Math.SQRT1_2) return null;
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
