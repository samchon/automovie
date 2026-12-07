import { AutoMovieEngineSolidVector } from "@automovie/engine";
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
  const d: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    p,
    frame.origin,
  );

  return [
    AutoMovieEngineSolidVector.dot(d, frame.lateral),
    AutoMovieEngineSolidVector.dot(d, frame.up),
    AutoMovieEngineSolidVector.dot(d, frame.axis),
  ];
}
