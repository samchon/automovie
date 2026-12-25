import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import type { ISheetForm } from "./ISheetForm";
import { thinnestFace } from "./thinnestFace";

/**
 * Represent a thin convex solid as a sheet between the two parallel planes that enclose it
 * most closely.
 *
 * Returns `null` for a round solid or when `thread` runs within 45 degrees of the sheet normal
 * (projection length below `Math.SQRT1_2`).
 *
 * @param solid Convex box or hull solid.
 * @param thread Unit direction of the first thread in the solid's frame.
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
  const outline: readonly IAutoMovieVector3[] = prepareConvexHull2D()(
    corners.map(
      (corner: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: AutoMovieGeometryVector3.dot(along, corner),
        y: 0,
        z: AutoMovieGeometryVector3.dot(across, corner),
      }),
    ),
  );
  const area: number =
    Math.abs(
      outline.reduce(
        (sum: number, a: IAutoMovieVector3, index: number): number => {
          const b: IAutoMovieVector3 = outline[(index + 1) % outline.length]!;
          return sum + a.x * b.z - a.z * b.x;
        },
        0,
      ),
    ) / 2;
  return {
    origin: AutoMovieGeometryVector3.scale(normal, middle),
    along,
    across,
    outline,
    thickness,
    area,
  };
}
