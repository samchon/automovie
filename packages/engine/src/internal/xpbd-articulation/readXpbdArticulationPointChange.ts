import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Read linear velocity change at a point from a spatial change. */
export function readXpbdArticulationPointChange(
  change: readonly number[],
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    { x: change[3]!, y: change[4]!, z: change[5]! },
    AutoMovieEngineVector3.cross(
      { x: change[0]!, y: change[1]!, z: change[2]! },
      point,
    ),
  );
}
