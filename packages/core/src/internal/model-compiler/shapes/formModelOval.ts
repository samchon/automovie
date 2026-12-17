import type {
  IAutoMovieModelShapeOval,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";
import { createModelCell } from "./createModelCell";
import { divideModelCircle, type IModelArc } from "./divideModelArc";

/**
 * An oval bar along local Y with domed or flat ends, as one convex cell centred
 * midway between its first and last sections.
 *
 * Its domes are halves of `ellipsoid` of OpenJSCAD `4375468d31`
 * (`primitives/ellipsoid.js`), whose rings stand at equal steps of latitude, as
 * `roundedCylinder` there (`primitives/roundedCylinder.js`) ends a cylinder.
 *
 * @param length Distance between the first and the last section, metres.
 * @throws {Error} If a size or a count is invalid.
 */
export function formModelOval(
  shape: Pick<
    IAutoMovieModelShapeOval,
    "across" | "along" | "start" | "end" | "sides" | "latitudes"
  >,
  length: number,
): IModelSolid {
  const { across, along, latitudes, start = 0, end = 0 } = shape;
  for (const radius of [across, along])
    if (!(radius > 0 && radius < Infinity))
      throw new Error(`its radius of ${radius} is no positive length`);
  for (const depth of [start, end])
    if (!(depth >= 0 && depth < Infinity))
      throw new Error(`its dome's depth of ${depth} is no length`);
  if (!Number.isInteger(latitudes) || latitudes < 1)
    throw new Error(`its ${latitudes} latitudes are no positive whole number`);
  const { angles }: IModelArc = divideModelCircle(undefined, shape.sides);
  return createModelCell(
    [
      { sign: -1, depth: start },
      { sign: 1, depth: end },
    ].flatMap(({ sign, depth }): IAutoMovieVector3[] => {
      const points: IAutoMovieVector3[] = [];
      for (let k: number = 0; k < (depth === 0 ? 1 : latitudes); ++k) {
        const latitude: number = (k * Math.PI) / (2 * latitudes);
        for (const angle of angles)
          points.push({
            x: across * Math.cos(latitude) * Math.cos(angle),
            y: sign * (length / 2 + depth * Math.sin(latitude)),
            z: along * Math.cos(latitude) * Math.sin(angle),
          });
      }
      if (depth > 0) points.push({ x: 0, y: sign * (length / 2 + depth), z: 0 });
      return points;
    }),
  );
}
