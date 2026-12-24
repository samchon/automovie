import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";

/** Direction stations advance along, `v × u`. */
export function normal(
  frame: IAutoMovieLoftSectionFrame,
): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.cross(frame.v, frame.u);
}
