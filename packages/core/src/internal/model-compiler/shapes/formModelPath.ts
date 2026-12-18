import type {
  IAutoMovieModelShapePath,
  IAutoMovieProfilePoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";
import type { IModelBar } from "./IModelBar";
import { createModelBar } from "./createModelBar";
import { createModelRod } from "./createModelRod";
import { readModelPoint } from "./readModelPoint";
import { sampleModelArc } from "./sampleModelArc";

/**
 * One round bar between every two neighbouring points, placed as MuJoCo
 * `da8449a12f` places a geometry between two (`mjCGeom::Compile`,
 * `src/user/user_objects.cc`).
 *
 * @throws {Error} If the points are too few or two neighbours meet. A closed
 *   path of two would lay one bar twice.
 */
export function formModelPath(shape: IAutoMovieModelShapePath): IModelSolid[] {
  const closed: boolean = shape.closed === true;
  const points: IAutoMovieVector3[] = shape.points.flatMap(
    (point): IAutoMovieVector3[] =>
      "center" in point
        ? sampleModelArc(point).map(
            ({ x, y }: IAutoMovieProfilePoint): IAutoMovieVector3 => ({
              x,
              y,
              z: 0,
            }),
          )
        : [readModelPoint(point)],
  );
  if (points.length < (closed ? 3 : 2))
    throw new Error(
      `its ${points.length} points make no ${closed ? "closed" : "open"} path`,
    );
  return points
    .slice(closed ? 0 : 1)
    .map((_: IAutoMovieVector3, i: number): IModelSolid => {
      const bar: IModelBar = createModelBar(
        points[i]!,
        points[(i + 1) % points.length]!,
      );
      return createModelRod(shape, bar.length, bar.frame);
    });
}
