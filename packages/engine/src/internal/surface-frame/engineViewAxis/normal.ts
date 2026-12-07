import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";

/** Direction stations advance along, `v × u`. */
export function normal(
  frame: IAutoMovieLoftSectionFrame,
): AutoMovieVector3Tuple {
  return AutoMovieEngineSolidVector.cross(frame.v, frame.u);
}
