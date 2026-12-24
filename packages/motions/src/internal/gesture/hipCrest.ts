import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { sided } from "../social-act/sided";
import { laidPlace } from "./laidPlace";

/** The skin of a hip, out to its side, with the fingers of a palm on it ahead when the thumb points back. */
export function hipCrest(
  side: AutoMovieHumanSide,
  thumb: "back" | "ahead",
): IAutoMovieMotionFrameTarget {
  return laidPlace(side, {
    region: sided("hip", side),
    link: "hips",
    normal: { x: 1, y: 0, z: 0 },
    fingers: { x: 0, y: -0.3, z: thumb === "back" ? 1 : -1 },
  });
}
