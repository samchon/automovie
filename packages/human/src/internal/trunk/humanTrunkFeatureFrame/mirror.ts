import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";

import { cross } from "./cross";

export function mirror(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  function flip(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [v[0], v[1], -v[2]];
  }

  return {
    origin: flip(frame.origin),
    axis: flip(frame.axis),
    up: flip(frame.up),
    lateral: cross(flip(frame.axis), flip(frame.up)),
  };
}
