import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A foot's heading from its rotation, read off its lateral axis: a pitch
 * leaves that axis level, so the heading holds when a folded shank carries
 * the foot's pitch past vertical, where its forward axis points backward.
 * Parameter rotation: The foot's world rotation, a heading and a pitch.
 * Returns: Degrees about +Y.
 */
export function humanFootHeading(rotation: IAutoMovieQuaternion): number {
  const lateral: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  return (Math.atan2(-lateral.z, lateral.x) * 180) / Math.PI;
}
