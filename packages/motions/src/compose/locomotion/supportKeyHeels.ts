import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { supportContactOnFloor } from "./supportContactOnFloor";
import { humanFootSockets } from "../../posture/internal/humanFootSockets";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/*
 * Keep the horizontal heel datum of a foot already on an unnamed floor
 * placement (`supportKey.solved`): each foot whose contact has a floor target
 * holds its heel where its toes and that target put it, or, on the ball or the
 * toe with the heel above the floor, its lowest bearing socket on the target's
 * height. A foot already planted on its target keeps the heading it stands
 * at. A foot set down anew takes the heading of the stance's stated posture,
 * which carries the stance's turn, or keeps the key before's when the stance
 * states none.
 * Parameter body: The body.
 * Parameter miss: How far a contact may miss its target, millimetres.
 * Returns: The reader, of the key before (the seed), the posture kept nearest,
 * the stance's contacts, each contact's target point, or null for one without
 * a place, and whether `preferred` is the stance's own stated posture, placed
 * and turned for this stance: the heel targets of the fit.
 */
export function prepareSupportKeyHeels(
  body: IAutoMovieMotionHumanBody,
  miss: number,
): (
  from: IAutoMovieMotionHumanPosture,
  preferred: IAutoMovieMotionHumanPosture,
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  points: readonly (IAutoMovieVector3 | null)[],
  stated: boolean,
) => IAutoMovieMotionHumanBodyFitTypes.ITarget[] {
  const left: IFoot | undefined = footOf(body, "left");
  const right: IFoot | undefined = footOf(body, "right");
  return (
    from: IAutoMovieMotionHumanPosture,
    preferred: IAutoMovieMotionHumanPosture,
    contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
    points: readonly (IAutoMovieVector3 | null)[],
    stated: boolean,
  ): IAutoMovieMotionHumanBodyFitTypes.ITarget[] => {
    const feet: IHeel[] = contacts.flatMap(
      (
        contact: IAutoMovieMotionHumanSupport.IContact,
        k: number,
      ): IHeel[] => {
        const target: IAutoMovieVector3 | null = points[k] ?? null;
        const foot: IFoot | undefined =
          contact.part === "leftFoot"
            ? left
            : contact.part === "rightFoot"
              ? right
              : undefined;
        return target === null ||
          !supportContactOnFloor(target) ||
          foot === undefined
          ? []
          : [{ ...foot, target }];
      },
    );
    if (feet.length === 0) return [];
    const names: readonly AutoMovieHumanoidBone[] = feet
      .flatMap((foot: IHeel): AutoMovieHumanoidBone[] => [
        foot.frame.bone,
        foot.toes,
      ])
      .filter(
        (
          value: AutoMovieHumanoidBone,
          at: number,
          list: readonly AutoMovieHumanoidBone[],
        ): boolean => list.indexOf(value) === at,
      );
    const bones: IAutoMovieResolvedBones = poseBones(
      body,
      resolveHumanPosture(body, from).pose,
      names,
    );
    const intended: IAutoMovieResolvedBones =
      preferred === from
        ? bones
        : poseBones(body, resolveHumanPosture(body, preferred).pose, names);
    return feet.map((foot: IHeel): IAutoMovieMotionHumanBodyFitTypes.ITarget => {
      const heel: IAutoMovieVector3 =
        AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
          foot.frame,
          bones[foot.heelIndex]!,
        );
      const toes: IAutoMovieVector3 =
        bones[foot.toesIndex]!.worldPosition;
      const current: IAutoMovieMotionHumanFoot.ISocket[] = humanFootSockets(
        body,
        bones,
        foot.side,
      );
      const planted: boolean =
        Math.hypot(toes.x - foot.target.x, toes.z - foot.target.z) <=
          miss / 1000 &&
        current.some(
          (socket: (typeof current)[number]): boolean =>
            Math.abs(socket.point.y - foot.target.y) <= HUMAN_FOOT_BEARING,
        );
      // A retained floor target carries its actual bearing surface forward.
      // A requested new foot placement uses the preferred posture's sole.
      const sole: IAutoMovieMotionHumanFoot.ISocket[] =
        planted || intended === bones
          ? current
          : humanFootSockets(body, intended, foot.side);
      // A planted foot keeps its heading. A foot set down anew under a stated
      // stance posture takes that posture's heading, which carries the
      // stance's turn: the swing otherwise leaves the foot at whatever heading
      // its lift key solved, so a turning walk sets its feet down unturned and
      // a later stance bearing on the foot has to hold that heading. A stance
      // without a stated posture prefers the unturned entry, so its step keeps
      // the heading the swing carried.
      const heading: IAutoMovieVector3 =
        planted || !stated || intended === bones
          ? AutoMovieEngineVector3.subtract(heel, toes)
          : AutoMovieEngineVector3.subtract(
              AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
                foot.frame,
                intended[foot.heelIndex]!,
              ),
              intended[foot.toesIndex]!.worldPosition,
            );
      const lowest: (typeof sole)[number] = sole.reduce(
        (
          a: (typeof sole)[number],
          b: (typeof sole)[number],
        ): (typeof sole)[number] => (a.point.y <= b.point.y ? a : b),
      );
      // A foot supported on the ball or toe can carry its heel above the
      // floor in quadruped or half kneel. Place the supporting skin itself.
      if (sole[0]!.point.y > lowest.point.y + HUMAN_FOOT_BEARING) {
        const socket: IAutoMovieHumanoidSurfaces.IFrame =
          lowest.socket === "heel"
            ? foot.frame
            : lowest.socket === "ball"
              ? foot.ball
              : foot.toe;
        return {
          bone: socket.bone,
          point: socket.point,
          goal: foot.target,
          axes: ["y"],
        };
      }
      return {
        bone: foot.frame.bone,
        point: foot.frame.point,
        goal: {
          x: foot.target.x + heading.x,
          y: foot.target.y,
          z: foot.target.z + heading.z,
        },
        axes: ["x", "y", "z"],
      };
    });
  };
}

/*
 * One foot's fixed sole, none where the rig has no heel socket.
 */
function footOf(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IFoot | undefined {
  const sockets: IAutoMovieHumanoidSurfaces["sockets"] = body.surfaces.sockets;
  const left: boolean = side === "left";
  const frame: IAutoMovieHumanoidSurfaces.IFrame | undefined = left
    ? sockets.heelLeft
    : sockets.heelRight;
  if (frame === undefined) return undefined;
  return {
    side,
    frame,
    ball: left ? sockets.ballLeft : sockets.ballRight,
    toe: left ? sockets.toeLeft : sockets.toeRight,
    heelIndex: AutoMovieEngineBoneIndex[frame.bone],
    toes: left ? "leftToes" : "rightToes",
    toesIndex: left
      ? AutoMovieEngineBoneIndex.leftToes
      : AutoMovieEngineBoneIndex.rightToes,
  };
}

/*
 * A foot's fixed sole: its side, the rig's heel, ball and toe sockets, and the
 * bones they and the toe datum are read on.
 */
interface IFoot {
  side: AutoMovieHumanSide;
  frame: IAutoMovieHumanoidSurfaces.IFrame;
  ball: IAutoMovieHumanoidSurfaces.IFrame;
  toe: IAutoMovieHumanoidSurfaces.IFrame;
  heelIndex: number;
  toes: AutoMovieHumanoidBone;
  toesIndex: number;
}

/*
 * A foot whose sole bears on the floor and the toe datum's world-metre target.
 */
interface IHeel extends IFoot {
  target: IAutoMovieVector3;
}
