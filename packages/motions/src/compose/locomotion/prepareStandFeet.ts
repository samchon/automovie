import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { humanFootRoll } from "../../posture/internal/humanFootRoll";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootSockets } from "../../posture/internal/prepareHumanFootSockets";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanStandFeet } from "../../internal/foot-support/IHumanStandFeet";
import type { IHumanStandFoot } from "../../internal/foot-support/IHumanStandFoot";
import { STAND_TOE_OUT } from "../../internal/foot-support/STAND_TOE_OUT";
import { preparePlaceStandFoot } from "../../internal/foot-support/preparePlaceStandFoot";

/*
 * A quiet stance's feet from the displayed entry, flattened by rolling about the
 * displayed bearing socket, as data (`placeStandFoot` reads them at a ratio).
 * Parameter body: The body.
 * Returns: The feet of a displayed state at a quiet heading, degrees.
 */
export function prepareStandFeet(
  body: IAutoMovieMotionHumanBody,
): (entry: IAutoMovieMotionHumanEntryState, yaw: number) => IHumanStandFeet {
  const leftFoot: ReturnType<typeof prepareFoot> = prepareFoot(body, "left");
  const rightFoot: ReturnType<typeof prepareFoot> = prepareFoot(body, "right");
  const placeLeft: ReturnType<typeof preparePlaceStandFoot> =
    preparePlaceStandFoot(body, "left");
  const placeRight: ReturnType<typeof preparePlaceStandFoot> =
    preparePlaceStandFoot(body, "right");
  return (entry, yaw) => {
    const wantsLeft: boolean = entry.feet.left.planted;
    const wantsRight: boolean = entry.feet.right.planted;
    let leftToes: number | undefined;
    let rightToes: number | undefined;
    if (wantsLeft || wantsRight)
      for (const joint of entry.pose.joints) {
        if (wantsLeft && joint.bone === "leftToes")
          leftToes ??= joint.flexion ?? 0;
        else if (wantsRight && joint.bone === "rightToes")
          rightToes ??= joint.flexion ?? 0;
        if (
          (!wantsLeft || leftToes !== undefined) &&
          (!wantsRight || rightToes !== undefined)
        )
          break;
      }
    const leftSockets: readonly IAutoMovieMotionHumanFoot.ISocket[] = entry.feet
      .left.planted
      ? leftFoot.sockets(entry.pose)
      : [];
    const rightSockets: readonly IAutoMovieMotionHumanFoot.ISocket[] = entry
      .feet.right.planted
      ? rightFoot.sockets(entry.pose)
      : [];
    const heights: readonly number[] = [...leftSockets, ...rightSockets].map(
      (s: IAutoMovieMotionHumanFoot.ISocket): number => s.point.y,
    );
    const floor: number =
      entry.feet.left.planted || entry.feet.right.planted
        ? Math.min(...heights)
        : 0;
    const left: IHumanStandFoot = entry.feet.left.planted
      ? leftFoot.planted(entry, leftSockets, leftToes ?? 0)
      : leftFoot.placed(entry, yaw, floor);
    const right: IHumanStandFoot = entry.feet.right.planted
      ? rightFoot.planted(entry, rightSockets, rightToes ?? 0)
      : rightFoot.placed(entry, yaw, floor);
    return {
      yaw,
      left,
      right,
      flat: {
        left: placeLeft(left)(1).ankle,
        right: placeRight(right)(1).ankle,
      },
    };
  };
}

/*
 * One foot of the stance: its sockets on a pose, and the foot as the entry
 * plants it or as it is placed beside the other.
 */
interface IFoot {
  sockets: (pose: IAutoMoviePose) => IAutoMovieMotionHumanFoot.ISocket[];
  planted: (
    entry: IAutoMovieMotionHumanEntryState,
    sockets: readonly IAutoMovieMotionHumanFoot.ISocket[],
    toes: number,
  ) => IHumanStandFoot;
  placed: (
    entry: IAutoMovieMotionHumanEntryState,
    yaw: number,
    floor: number,
  ) => IHumanStandFoot;
}

function prepareFoot(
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
