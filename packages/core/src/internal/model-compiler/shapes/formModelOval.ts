import type {
  IAutoMovieModelShapeOval,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";
import { createModelCell } from "./createModelCell";
import { divideModelCircle } from "./divideModelCircle";
import type { IModelArc } from "./IModelArc";
import { measureModelDome } from "./measureModelDome";
import type { IModelOvalSize } from "./IModelOvalSize";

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
    "start" | "end" | "sides" | "latitudes"
  >,
  { across, along }: IModelOvalSize,
  length: number,
): IModelSolid {
  const { latitudes } = shape;
  if (!Number.isInteger(latitudes) || latitudes < 1)
    throw new Error(`its ${latitudes} latitudes are no positive whole number`);
  const { angles }: IModelArc = divideModelCircle(undefined, shape.sides);
  return createModelCell(
    [
      { sign: -1, depth: measureModelDome(shape.start, length) },
      { sign: 1, depth: measureModelDome(shape.end, length) },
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
