import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

/** The frame's normal `v x u`, toward increasing station. */
export function humanLimbFrameNormal(
  f: IAutoMovieLoftSectionFrame,
): AutoMovieVector3Tuple {
  return AutoMovieCoreSolidVector.cross(f.v, f.u);
}
