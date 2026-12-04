import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";

import { dot } from "./dot";

export function local(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  p: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const d: AutoMovieVector3Tuple = [
    p[0] - frame.origin[0],
    p[1] - frame.origin[1],
    p[2] - frame.origin[2],
  ];

  return [dot(d, frame.lateral), dot(d, frame.up), dot(d, frame.axis)];
}
