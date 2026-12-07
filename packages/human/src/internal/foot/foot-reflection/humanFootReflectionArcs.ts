import type { IAutoMovieHumanFootReflection } from "@automovie/interface";

import { HUMAN_FOOT_GEOMETRY_TWO_PI } from "../foot-geometry/HUMAN_FOOT_GEOMETRY_TWO_PI";
import { humanFootGeometryWrap } from "../foot-geometry/humanFootGeometryWrap";

/** A left foot's arcs of a ring for a side. */
export function humanFootReflectionArcs(
  list: IAutoMovieHumanFootReflection.ArcsList,
  sign: 1 | -1,
): IAutoMovieHumanFootReflection.ArcsResult {
  return sign === 1
    ? list.map((a: [number, number]): [number, number] => [a[0], a[1]])
    : [...list]
        .reverse()
        .map((a: [number, number]): [number, number] => [
          humanFootGeometryWrap(HUMAN_FOOT_GEOMETRY_TWO_PI - a[1]),
          humanFootGeometryWrap(HUMAN_FOOT_GEOMETRY_TWO_PI - a[0]),
        ]);
}
