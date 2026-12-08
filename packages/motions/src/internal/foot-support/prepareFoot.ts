import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { HumanFootRotation } from "./HumanFootRotation";
import type { IFoot } from "./IFoot";
import { STAND_TOE_OUT } from "./STAND_TOE_OUT";
import { humanFootHeading } from "./humanFootHeading";
import { humanFootPitch } from "./humanFootPitch";
import { humanFootRoll } from "./humanFootRoll";
import { prepareHumanFootSockets } from "./prepareHumanFootSockets";

export function prepareFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IFoot {
  const left: boolean = side === "left";
  const turn: number = left ? STAND_TOE_OUT : -STAND_TOE_OUT;
  const rest: IAutoMovieVector3 =
    body.rest[
      left
        ? AutoMovieEngineBoneIndex.leftFoot
        : AutoMovieEngineBoneIndex.rightFoot
    ]!;
  const heel: AutoMovieHumanoidBone = (
    left ? body.surfaces.sockets.heelLeft : body.surfaces.sockets.heelRight
  ).bone;
  const ball: AutoMovieHumanoidBone = (
    left ? body.surfaces.sockets.ballLeft : body.surfaces.sockets.ballRight
  ).bone;
  const toe: AutoMovieHumanoidBone = (
    left ? body.surfaces.sockets.toeLeft : body.surfaces.sockets.toeRight
  ).bone;
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    heel,
    ...(ball === heel ? [] : [ball]),
    ...(toe === heel || toe === ball ? [] : [toe]),
  ]);
  const sockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, side);
  const footOf: (
    entry: IAutoMovieMotionHumanEntryState,
  ) => IAutoMovieMotionHumanEntryState.IFoot = left
    ? ({ feet }) => feet.left
    : ({ feet }) => feet.right;
  const contact: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "mtp",
  )();
  return {
    sockets: (pose) => sockets(bones(pose)),
    // A planted foot keeps the heading it stands at: turned on the floor
    // about its bearing socket, the rest of a sole lying on the floor would
    // slide across it, so the stance's legs take the difference instead.
    planted: (entry, points, toes) => {
      const rotation: IAutoMovieQuaternion = footOf(entry).rotation;
      return {
        type: "planted",
        pivot: points.reduce(
          (
            low: IAutoMovieMotionHumanFoot.ISocket,
            next: IAutoMovieMotionHumanFoot.ISocket,
          ): IAutoMovieMotionHumanFoot.ISocket =>
            next.point.y < low.point.y ? next : low,
        ),
        heading: humanFootHeading(rotation),
        pitch: humanFootPitch(rotation),
        roll: humanFootRoll(rotation),
        toes,
      };
    },
    placed: (entry, yaw, floor) => ({
      type: "placed",
      placement: {
        ankle: prepareHumanFramePoint({
          origin: { ...entry.posture.root, y: floor },
          yaw,
        })(rest),
        rotation: HumanFootRotation(yaw + turn, 0),
      },
      contact: { ...contact },
    }),
  };
}
