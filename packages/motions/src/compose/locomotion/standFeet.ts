import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import type { IHumanStandFeet } from "./IHumanStandFeet";
import type { IHumanStandFoot } from "./IHumanStandFoot";
import { placeStandFoot } from "./placeStandFoot";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFootSockets } from "../../posture/internal/humanFootSockets";
import { humanFootRoll } from "../../posture/internal/humanFootRoll";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { STAND_TOE_OUT } from "./STAND_TOE_OUT";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * A quiet stance's feet from the displayed entry, flattened by rolling about the
 * displayed bearing socket, as data (`placeStandFoot` reads them at a share).
 * Parameter body: The body.
 * Parameter entry: The displayed state.
 * Parameter yaw: The quiet heading, degrees.
 * Returns: The feet.
 */
export function standFeet(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanEntryState,
  yaw: number,
): IHumanStandFeet {
  const sides: readonly ["left", "right"] = ["left", "right"];
  const requested: AutoMovieHumanoidBone[] = [];
  for (const side of sides)
    if (entry.feet[side].planted)
      for (const socket of ["heel", "ball", "toe"] as const)
        if (
          !requested.includes(
            body.surfaces.sockets[
              `${socket}${side === "left" ? "Left" : "Right"}`
            ].bone,
          )
        )
          requested.push(
            body.surfaces.sockets[
              `${socket}${side === "left" ? "Left" : "Right"}`
            ].bone,
          );
  const bones: IAutoMovieResolvedBones = poseBones(body, entry.pose, requested);
  const planted: AutoMovieHumanSide[] = sides.filter(
    (side: AutoMovieHumanSide): boolean => entry.feet[side].planted,
  );
  const socketsBySide: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.ISocket[]>
  > = {};
  for (const side of planted)
    socketsBySide[side] = humanFootSockets(body, bones, side);
  const floor: number =
    planted.length === 0
      ? 0
      : Math.min(
          ...planted.flatMap((side: AutoMovieHumanSide): number[] =>
            socketsBySide[side]!.map(
              (s: IAutoMovieMotionHumanFoot.ISocket): number => s.point.y,
            ),
          ),
        );
  function foot(side: AutoMovieHumanSide): IHumanStandFoot {
    if (!entry.feet[side].planted)
      return {
        type: "placed",
        placement: {
          ankle: humanFramePoint(
            { origin: { ...entry.posture.root, y: floor }, yaw },
            body.rest[AutoMovieEngineBoneIndex[`${side}Foot`]]!,
          ),
          rotation: HumanFootRotation(
            yaw + (side === "left" ? STAND_TOE_OUT : -STAND_TOE_OUT),
            0,
          ),
        },
        contact: humanFootOffset(body, side, "mtp"),
      };
    // A planted foot keeps the heading it stands at: turned on the floor
    // about its bearing socket, the rest of a sole lying on the floor would
    // slide across it, so the stance's legs take the difference instead.
    const rotation: IAutoMovieQuaternion = entry.feet[side].rotation;
    return {
      type: "planted",
      pivot: socketsBySide[side]!.reduce(
        (
          low: IAutoMovieMotionHumanFoot.ISocket,
          next: IAutoMovieMotionHumanFoot.ISocket,
        ): IAutoMovieMotionHumanFoot.ISocket =>
          next.point.y < low.point.y ? next : low,
      ),
      heading: humanFootHeading(rotation),
      pitch: humanFootPitch(rotation),
      roll: humanFootRoll(rotation),
      toes:
        entry.pose.joints.find(
          (j: IAutoMovieJointPose): boolean => j.bone === `${side}Toes`,
        )?.flexion ?? 0,
    };
  }
  const left: IHumanStandFoot = foot("left");
  const right: IHumanStandFoot = foot("right");
  return {
    yaw,
    left,
    right,
    flat: {
      left: placeStandFoot(body, "left", left, 1).ankle,
      right: placeStandFoot(body, "right", right, 1).ankle,
    },
  };
}
