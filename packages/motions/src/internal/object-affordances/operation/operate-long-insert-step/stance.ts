import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The translation that carries the entry's stance a distance along the line.
 * Parameter toward: The unit horizontal line.
 * Parameter x: Metres along it.
 * Returns: The carry.
 */
export function stance(
  toward: IAutoMovieVector3,
  x: number,
): IAutoMovieMotionHumanSupportCarry.ICarry {
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(toward, x);
  return {
    point: (p: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(p, shift),
    turn: { x: 0, y: 0, z: 0, w: 1 },
    yaw: 0,
  };
}
