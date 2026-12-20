import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

/** The frame's normal `v x u`, toward increasing station. */
export function humanLimbFrameNormal(
  f: IAutoMovieLoftSectionFrame,
): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.cross(f.v, f.u);
}
