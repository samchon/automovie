import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";

/** Direction stations advance along, `v × u`. */
export function normal(
  frame: IAutoMovieLoftSectionFrame,
): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.cross(frame.v, frame.u);
}
