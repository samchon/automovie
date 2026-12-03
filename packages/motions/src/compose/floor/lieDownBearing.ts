import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanFootSockets } from "../../posture/internal/prepareHumanFootSockets";

export namespace lieDownBearing {
  /*
   * The sole socket each foot bears on at the first phase's end: the lowest of
   * its sockets there (the heels sitting down, the toes kneeling), chosen once so
   * the held point never switches.
   *
   * Part of `lieDown.plan`, which prepares it once per plan.
   * Parameter prepared: What the plan prepared for it.
   * Returns: The reader of each foot's bearing socket, by its place among the
   * sole's sockets, at the feet's bones where the first phase ends.
   */
  export function prepareLieDownBearing(
    prepared: ILieDownBearingPrepared,
  ): (end: IAutoMovieResolvedBones) => Record<AutoMovieHumanSide, number> {
    const { body }: ILieDownBearingPrepared = prepared;
    const left: ReturnType<typeof prepareHumanFootSockets> =
      prepareHumanFootSockets(body, "left");
    const right: ReturnType<typeof prepareHumanFootSockets> =
      prepareHumanFootSockets(body, "right");
    return (
      end: IAutoMovieResolvedBones,
    ): Record<AutoMovieHumanSide, number> => ({
      left: lieDownBearingLowest(left(end)),
      right: lieDownBearingLowest(right(end)),
    });
  }

  /*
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

  /*
   * What `lieDown.plan` prepared for its bearing sockets.
   */
  export interface ILieDownBearingPrepared {
    /*
     * The `body` `lieDown.plan` prepared.
     */
    body: IAutoMovieMotionHumanBody;
  }
}
