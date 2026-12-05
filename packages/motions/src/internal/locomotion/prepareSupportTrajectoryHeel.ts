import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The level-heel goal of a foot: its heel socket's sole normal pointing down
 * at the toe joint's height.
 * Parameter body: The canonical motion body.
 * Parameter part: The foot.
 * Returns: A fit target on the heel bone, by the toe joint's goal, world metres.
 */
export function prepareSupportTrajectoryHeel(
  body: IAutoMovieMotionHumanBody,
  part: IAutoMovieMotionHumanSupport.Part,
): (at: IAutoMovieVector3) => IAutoMovieMotionHumanBodyFitTypes.ITarget {
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    part === "leftFoot"
      ? body.surfaces.sockets.heelLeft
      : body.surfaces.sockets.heelRight;
  return (at) => ({
    bone: socket.bone,
    axes: [],
    goal: at,
    normal: { local: socket.normal, world: { x: 0, y: -1, z: 0 } },
  });
}
