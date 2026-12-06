import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
} from "@automovie/interface";
import {
  AutoMovieEngineKinematics,
  AutoMovieEngineBoneIndex,
} from "@automovie/engine";
import type { IFoot } from "./IFoot";
import {
  prepareHumanFootSockets,
} from "../../foot-support/prepareHumanFootSockets";

/**
 * One foot's fixed sole, none where the rig has no heel socket.
 */
export function footOf(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IFoot | undefined {
  const sockets: IAutoMovieMotionHumanBody["surfaces"]["sockets"] =
    body.surfaces.sockets;
  const left: boolean = side === "left";
  const frame: IAutoMovieHumanoidSurfaces.IFrame | undefined = left
    ? sockets.heelLeft
    : sockets.heelRight;
  if (frame === undefined) return undefined;
  return {
    side,
    frame,
    bones: [frame.bone, left ? "leftToes" : "rightToes"],
    heel: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      frame,
    ),
    sole: prepareHumanFootSockets(body, side),
    ball: left ? sockets.ballLeft : sockets.ballRight,
    toe: left ? sockets.toeLeft : sockets.toeRight,
    heelIndex: AutoMovieEngineBoneIndex[frame.bone],
    toesIndex: left
      ? AutoMovieEngineBoneIndex.leftToes
      : AutoMovieEngineBoneIndex.rightToes,
  };
}
