import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanFaceCentresEye } from "../../head/face-centres/humanFaceCentresEye";

/** Thin delegate to {@link humanFaceCentresEye} for `kinematics/f1-frames`. */
export function humanF1FaceCentresEye(
  globe: AutoMovieVector3Tuple,
  endocanthion: AutoMovieVector3Tuple,
  exocanthion: AutoMovieVector3Tuple,
  forward: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  return humanFaceCentresEye(globe, endocanthion, exocanthion, forward);
}
