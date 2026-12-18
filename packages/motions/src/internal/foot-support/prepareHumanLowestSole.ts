import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootSockets } from "./prepareHumanFootSockets";

/**
 * The lowest of both feet's sole sockets on displayed bones: what meets a
 * level floor first as the body comes down without turning.
 * Parameter body: The body.
 * Returns: The reader of that socket's world point from the displayed bones.
 */
export function prepareHumanLowestSole(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  const feet: ReadonlyArray<ReturnType<typeof prepareHumanFootSockets>> = (
    ["left", "right"] as const
  ).map((side: AutoMovieHumanSide) => prepareHumanFootSockets(body, side));
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 =>
    feet
      .flatMap((foot) => foot(bones))
      .reduce(
        (
          low: IAutoMovieMotionHumanFoot.ISocket,
          socket: IAutoMovieMotionHumanFoot.ISocket,
        ): IAutoMovieMotionHumanFoot.ISocket =>
          socket.point.y < low.point.y ? socket : low,
      ).point;
}
