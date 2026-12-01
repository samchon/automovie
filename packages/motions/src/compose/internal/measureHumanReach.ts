import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanReach, IAutoMovieVector3 } from "@automovie/interface";

/*
 * The reach from a root joint to a point.
 * Parameter root: The limb's root joint, world metres.
 * Parameter length: The limb's two segments laid straight, metres.
 * Parameter point: The point the limb's end is asked to take, world metres.
 * Returns: The check.
 */
export function measureHumanReach(
  root: IAutoMovieVector3,
  length: number,
  point: IAutoMovieVector3,
): IAutoMovieMotionHumanReach.ICheck {
  const distance: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(point, root),
  );
  return {
    root,
    length,
    distance,
    shortfall: Math.max(0, distance - length),
  };
}
