import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/solid/AutoMovieCoreSolidVector";

/** Direction stations advance along, `v × u`. */
export function normal(
  frame: IAutoMovieLoftSectionFrame,
): AutoMovieVector3Tuple {
  return AutoMovieCoreSolidVector.cross(frame.v, frame.u);
}
