import type {
  IAutoMovieModelShapeEllipsoid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";
import { createModelCell } from "./createModelCell";
import { divideModelCircle } from "./divideModelCircle";
import type { IModelArc } from "./IModelArc";

/**
 * A flat-faced ellipsoid, or a sector of one, as one convex cell.
 *
 * Its corners stand at equal steps of latitude and longitude, as in `ellipsoid`
 * of OpenJSCAD `4375468d31` (`primitives/ellipsoid.js`).
 *
 * @throws {Error} If a semi-axis or a count is invalid, or a sector of more than
 *   half a turn would not be convex.
 */
export function formModelEllipsoid(
  shape: IAutoMovieModelShapeEllipsoid,
): IModelSolid {
  const { radii, latitudes, arc } = shape;
  for (const radius of [radii.x, radii.y, radii.z])
    if (!(radius > 0 && radius < Infinity))
      throw new Error(`its radius of ${radius} is no positive length`);
  if (!Number.isInteger(latitudes) || latitudes < 2)
    throw new Error(`its ${latitudes} latitudes are fewer than two bands`);
  const { angles, full }: IModelArc = divideModelCircle(arc, shape.longitudes);
  if (!full && arc!.to - arc!.from > 180)
    throw new Error(
      `its sector from ${arc!.from} to ${arc!.to} degrees is not convex`,
    );
  const points: IAutoMovieVector3[] = [{ x: 0, y: -radii.y, z: 0 }];
  for (let k: number = 1; k < latitudes; ++k) {
    const polar: number = (Math.PI * k) / latitudes;
    for (const angle of angles)
      points.push({
        x: radii.x * Math.sin(polar) * Math.cos(angle),
        y: -radii.y * Math.cos(polar),
        z: radii.z * Math.sin(polar) * Math.sin(angle),
      });
  }
  points.push({ x: 0, y: radii.y, z: 0 });
  return createModelCell(points);
}
