import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";

export function body(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  u: number,
  v: number,
  w: number,
): AutoMovieVector3Tuple {
  return [0, 1, 2].map(
    (k: number): number =>
      frame.origin[k]! +
      u * frame.lateral[k]! +
      v * frame.up[k]! +
      w * frame.axis[k]!,
  ) as AutoMovieVector3Tuple;
}
