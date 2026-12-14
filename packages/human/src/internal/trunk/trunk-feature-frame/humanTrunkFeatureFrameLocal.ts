import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

/**
 * A body point's coordinates in a frame.
 *
 * @param p A body point, mm.
 * @returns `[u, v, w]`: along lateral, up and axis, mm.
 */
export function humanTrunkFeatureFrameLocal(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  p: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const d: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
    p,
    frame.origin,
  );

  return [
    AutoMovieCoreSolidVector.dot(d, frame.lateral),
    AutoMovieCoreSolidVector.dot(d, frame.up),
    AutoMovieCoreSolidVector.dot(d, frame.axis),
  ];
}
