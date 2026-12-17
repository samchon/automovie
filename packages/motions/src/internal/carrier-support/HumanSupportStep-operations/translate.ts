import type {
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A vertical translation of a plan.
 * Parameter dy: The rise, metres.
 * Returns: The carry.
 */
export function translate(
  dy: number,
): IAutoMovieMotionHumanSupportCarry.ICarry {
  return {
    point: (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p, y: p.y + dy }),
    turn: { x: 0, y: 0, z: 0, w: 1 },
    yaw: 0,
  };
}
