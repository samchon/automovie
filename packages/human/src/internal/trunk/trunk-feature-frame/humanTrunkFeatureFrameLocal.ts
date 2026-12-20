import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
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
  const d: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    p,
    frame.origin,
  );

  return [
    AutoMovieGeometrySolidVector.dot(d, frame.lateral),
    AutoMovieGeometrySolidVector.dot(d, frame.up),
    AutoMovieGeometrySolidVector.dot(d, frame.axis),
  ];
}
