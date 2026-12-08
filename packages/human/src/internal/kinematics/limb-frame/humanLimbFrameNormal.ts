import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

/** The frame's normal `v x u`, toward increasing station. */
export function humanLimbFrameNormal(f: IAutoMovieLoftSectionFrame): AutoMovieVector3Tuple {
  return AutoMovieEngineSolidVector.cross(f.v, f.u);
}
