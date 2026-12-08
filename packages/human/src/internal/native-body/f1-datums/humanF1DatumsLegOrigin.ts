import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { readHumanBoneOrigin } from "../datum-transport/readHumanBoneOrigin";

/** Read the hip joint centre (femur frame origin) as a skeletal bone datum. */
export function humanF1DatumsLegOrigin(
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
): AutoMovieVector3Tuple {
  return readHumanBoneOrigin(frames, "femur");
}
