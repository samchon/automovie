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
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { supportContactOnFloor } from "./supportContactOnFloor";
import { prepareHumanFootSockets } from "../../posture/internal/humanFootSockets";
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
  placed: readonly ISupportKeyHeelsPlaced[],
  stated: boolean,
) => IAutoMovieMotionHumanBodyFitTypes.ITarget[] {
  const left: IFoot | undefined = footOf(body, "left");
  const right: IFoot | undefined = footOf(body, "right");
  const leftBones: IHumanPoseBones = preparePoseBones(body, left?.bones ?? []);
  const rightBones: IHumanPoseBones = preparePoseBones(
    body,
    right?.bones ?? [],
  );
  const bothBones: IHumanPoseBones = preparePoseBones(body, [
    ...(left?.bones ?? []),
    ...(right?.bones ?? []),
  ]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    from: IAutoMovieMotionHumanPosture,
    preferred: IAutoMovieMotionHumanPosture,
    placed: readonly ISupportKeyHeelsPlaced[],
    stated: boolean,
  ): IAutoMovieMotionHumanBodyFitTypes.ITarget[] => {
    const feet: IHeel[] = placed.flatMap(
      ({ contact, point }: ISupportKeyHeelsPlaced): IHeel[] => {
        const target: IAutoMovieVector3 | null = point;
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
    const frames: IHumanPoseBones = feet.every(
      ({ side }: IHeel): boolean => side === "left",
    )
      ? leftBones
      : feet.every(({ side }: IHeel): boolean => side === "right")
        ? rightBones
        : bothBones;
    const bones: IAutoMovieResolvedBones = frames(resolve(from).pose);
    const intended: IAutoMovieResolvedBones =
      preferred === from ? bones : frames(resolve(preferred).pose);
    return feet.map((foot: IHeel): IAutoMovieMotionHumanBodyFitTypes.ITarget => {
      const heel: IAutoMovieVector3 = foot.heel(bones[foot.heelIndex]!);
      const toes: IAutoMovieVector3 = bones[foot.toesIndex]!.worldPosition;
      const current: IAutoMovieMotionHumanFoot.ISocket[] = foot.sole(bones);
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
          : foot.sole(intended);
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
              foot.heel(intended[foot.heelIndex]!),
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
 * A contact of the key and where it is placed, world metres, or null for one
 * without a place.
 */
export interface ISupportKeyHeelsPlaced {
  contact: IAutoMovieMotionHumanSupport.IContact;
  point: IAutoMovieVector3 | null;
}

/*
 * One foot's fixed sole, none where the rig has no heel socket.
 */
function footOf(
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

/*
 * A foot's fixed sole: its side, the rig's heel, ball and toe sockets, and the
 * bones they and the toe datum are read on.
 */
interface IFoot {
  side: AutoMovieHumanSide;
  frame: IAutoMovieHumanoidSurfaces.IFrame;
  ball: IAutoMovieHumanoidSurfaces.IFrame;
  toe: IAutoMovieHumanoidSurfaces.IFrame;
  heel: (bone: IAutoMovieResolvedBone) => IAutoMovieVector3;
  sole: ReturnType<typeof prepareHumanFootSockets>;
  bones: readonly AutoMovieHumanoidBone[];
  heelIndex: number;
  toesIndex: number;
}

/*
 * A foot whose sole bears on the floor and the toe datum's world-metre target.
 */
interface IHeel extends IFoot {
  target: IAutoMovieVector3;
}
