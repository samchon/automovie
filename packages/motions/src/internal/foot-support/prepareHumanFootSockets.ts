import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/**
 * A foot's three sole sockets on displayed bones, heel first, each placed on
 * the bone it rides: the toe socket of a profile with jointed toes moves with
 * the toes bone, not with the foot.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Returns: The reader of the heel, the ball and the toe from the displayed
 * bones.
 */
export function prepareHumanFootSockets(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => IAutoMovieMotionHumanFoot.ISocket[] {
  const sockets = (["heel", "ball", "toe"] as const).map(
    (socket: IAutoMovieMotionHumanFoot.Socket) => {
      const frame: IAutoMovieHumanoidSurfaces.IFrame =
        body.surfaces.sockets[
          `${socket}${side === "left" ? "Left" : "Right"}`
        ];
      return {
        socket,
        place: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
          frame,
        ),
        index: AutoMovieEngineBoneIndex[frame.bone],
      };
    },
  );
  return (bones: IAutoMovieResolvedBones): IAutoMovieMotionHumanFoot.ISocket[] =>
    sockets.map(
      ({ socket, place, index }): IAutoMovieMotionHumanFoot.ISocket => ({
        socket,
        point: place(bones[index]!),
      }),
    );
}
