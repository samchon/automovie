import type { IAutoMovieVector3 } from "@automovie/interface";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";


/** Read linear velocity change at a point from a spatial change. */
export function readXpbdArticulationPointChange(
  change: readonly number[],
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return addVector3(
    { x: change[3]!, y: change[4]!, z: change[5]! },
    crossVector3(
      { x: change[0]!, y: change[1]!, z: change[2]! },
      point,
    ),
  );
}
