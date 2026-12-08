import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/**
 * The place of a sole's lowest socket, the first on a tie.
 */
export function lieDownBearingLowest(
  sole: readonly IAutoMovieMotionHumanFoot.ISocket[],
): number {
  return sole.reduce(
    (
      lowest: number,
      socket: IAutoMovieMotionHumanFoot.ISocket,
      k: number,
    ): number => (socket.point.y < sole[lowest]!.point.y ? k : lowest),
    0,
  );
}
