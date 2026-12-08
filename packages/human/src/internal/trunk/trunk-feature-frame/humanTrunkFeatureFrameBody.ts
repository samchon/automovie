import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

/**
 * A frame's point as a body point.
 *
 * @param u Along lateral, mm.
 * @param v Along up, mm.
 * @param w Along the axis, mm.
 * @returns The body point, mm.
 */
export function humanTrunkFeatureFrameBody(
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
