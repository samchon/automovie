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
import { prepareHumanFrameWorld } from "../reference-frames/prepareHumanFrameWorld";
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
      const lowest: IAutoMovieMotionHumanFoot.ISocket = points.reduce(
        (
          low: IAutoMovieMotionHumanFoot.ISocket,
          next: IAutoMovieMotionHumanFoot.ISocket,
        ): IAutoMovieMotionHumanFoot.ISocket =>
          next.point.y < low.point.y ? next : low,
      );
      // A level sole can change its lowest socket by a rounding error in
      // forward kinematics. Preserve its held point on a numerical tie.
      const socket: IAutoMovieMotionHumanEntryState.ISupport["socket"] = entry.supports.find(
        (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          support.part === `${side}Foot` && support.kind === "plant",
      )?.socket;
      const held: IAutoMovieMotionHumanFoot.Socket | undefined =
        typeof socket === "string" ? socket : socket?.name;
      const rounding: number = Number.EPSILON * Math.max(body.measure.hipHeight, Math.abs(lowest.point.y));
      const previous: IAutoMovieMotionHumanFoot.ISocket | undefined = held === undefined
        ? undefined
        : points.find((point: IAutoMovieMotionHumanFoot.ISocket): boolean =>
            point.socket === held && point.point.y - lowest.point.y <= rounding,
          );
      return {
        type: "planted",
        pivot: previous ?? lowest,
        heading: humanFootHeading(rotation),
        pitch: humanFootPitch(rotation),
        roll: humanFootRoll(rotation),
        toes,
      };
    },
    placed: (entry, yaw, floor) => ({
      type: "placed",
      placement: {
        ankle: landing(entry, yaw, floor),
        rotation: HumanFootRotation(yaw + turn, 0),
      },
      contact: { ...contact },
    }),
  };

  /**
   * Finish the step beside the stance foot.
   *
   * Crenna et al. (2001, DOI 10.1111/j.1469-7793.2001.01059.x) use a
   * side-by-side final stance. At a later cut the foot may have passed it.
   * Project that stance onto the interval ahead of both the ankle and the
   * braking root (constant deceleration from v to rest gives vT/2).
   */
  function landing(
    entry: IAutoMovieMotionHumanEntryState,
    yaw: number,
    floor: number,
  ): IAutoMovieVector3 {
    const other: IAutoMovieMotionHumanEntryState.IFoot = left
      ? entry.feet.right
      : entry.feet.left;
    const swing: IAutoMovieMotionHumanEntryState.IFoot = footOf(entry);
    const duration: number | undefined = entry.from?.motion.interrupts.stand?.[0]?.blend;
    if (
      (entry.from?.family !== "walk" && entry.from?.family !== "approach") ||
      duration === undefined || swing.planted || !other.planted
    )
      return prepareHumanFramePoint({ origin: { ...entry.posture.root, y: floor }, yaw })(rest);
    const stance: IAutoMovieVector3 = body.rest[
      left
        ? AutoMovieEngineBoneIndex.rightFoot
        : AutoMovieEngineBoneIndex.leftFoot
    ]!;
    const radians: number = yaw * Math.PI / 180;
    const sine: number = Math.sin(radians);
    const cosine: number = Math.cos(radians);
    function forward(point: IAutoMovieVector3): number {
      return point.x * sine + point.z * cosine;
    }
    const speed: number = forward(entry.velocity.linear);
    const support: number = forward(other.ankle);
    const carried: number = forward(entry.posture.root) + rest.z + speed * duration / 2;
    const reach: number = forward(swing.ankle);
    const target: number = speed < 0
      ? Math.min(support, carried, reach)
      : Math.max(support, carried, reach);
    return prepareHumanFrameWorld(cosine, sine)(
      { ...other.ankle, y: floor },
      { x: rest.x - stance.x, y: rest.y, z: target - support },
    );
  }
}
