import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";
import type { ISupportKeyHeelsPlaced } from "../locomotion/ISupportKeyHeelsPlaced";
import { supportContactOnFloor } from "../support-contacts/supportContactOnFloor";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import type { IFoot } from "./prepare-support-key-heels/IFoot";
import type { IHeel } from "./prepare-support-key-heels/IHeel";
import { footOf } from "./prepare-support-key-heels/footOf";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

/**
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
 * Parameter retainBall: Keep an assisted rise on the ball bearing under
 * the planted toes, even when the hand pulls against the moving partner.
 * Returns: The reader, of the key before (the seed), the posture kept nearest,
 * the stance's contacts, each contact's target point, or null for one without
 * a place, and whether `preferred` is the stance's own stated posture, placed
 * and turned for this stance: the heel targets of the fit.
 */
export function prepareSupportKeyHeels(
  body: IAutoMovieMotionHumanBody,
  miss: number,
  retainBall: boolean = false,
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
  const demand: readonly AutoMovieHumanoidBone[] = [
    ...(left?.bones ?? []),
    ...(right?.bones ?? []),
  ];
  const bothBones: IHumanPoseBones = preparePoseBones(body, demand);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, demand);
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
    let intended: IAutoMovieResolvedBones | undefined =
      preferred === from ? bones : undefined;
    function preferredBones(): IAutoMovieResolvedBones {
      return (intended ??= frames(resolve(preferred).pose));
    }
    const retained: number[] = [];
    const balls: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [];
    const targets: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = feet.map((
      foot: IHeel,
      index: number,
    ): IAutoMovieMotionHumanBodyFitTypes.ITarget => {
      const toes: IAutoMovieVector3 = bones[foot.toesIndex]!.worldPosition;
      const current: IAutoMovieMotionHumanFoot.ISocket[] = foot.sole(bones);
      const planted: boolean =
        Math.hypot(toes.x - foot.target.x, toes.z - foot.target.z) <=
          miss / 1000 &&
        current.some(
          (socket: (typeof current)[number]): boolean =>
            Math.abs(socket.point.y - foot.target.y) <= HUMAN_FOOT_BEARING,
        );
      // A level toe joint and a lowest-point floor constraint alone can
      // exchange a bearing ball for the heel. The foot then shortens its
      // horizontal projection and cannot return flat on the same support.
      const ball = current[1]!.point;
      if (
        retainBall && planted && Math.abs(ball.y - foot.target.y) <= HUMAN_FOOT_BEARING
      )
        balls.push({
          bone: foot.ball.bone,
          point: foot.ball.point,
          goal: { x: ball.x, y: foot.target.y, z: ball.z },
          axes: ["x", "y", "z"],
          required: true,
        });
      // A retained floor target carries its actual bearing surface forward.
      // A requested new foot placement uses the preferred posture's sole.
      if (planted && stated && preferred !== from) retained.push(index);
      const sole: IAutoMovieMotionHumanFoot.ISocket[] =
        planted || preferred === from ? current : foot.sole(preferredBones());
      const raised: IAutoMovieMotionHumanBodyFitTypes.ITarget | undefined =
        raisedHeel(foot, sole);
      if (raised !== undefined) return raised;
      // A planted foot keeps its heading. A foot set down anew under a stated
      // stance posture takes that posture's heading, which carries the
      // stance's turn: the swing otherwise leaves the foot at whatever heading
      // its lift key solved, so a turning walk sets its feet down unturned and
      // a later stance bearing on the foot has to hold that heading. A stance
      // without a stated posture prefers the unturned entry, so its step keeps
      // the heading the swing carried.
      const heading: IAutoMovieVector3 =
        planted || !stated || preferred === from
          ? AutoMovieCoreVector3.subtract(current[0]!.point, toes)
          : AutoMovieCoreVector3.subtract(
              sole[0]!.point,
              preferredBones()[foot.toesIndex]!.worldPosition,
            );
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
    // A stated rise onto the ball overrides the previous flat heel. Reuse
    // the stated frames for both feet, including a retained floor contact.
    if (
      retained.length > 0 &&
      targets.some((target): boolean => target.axes?.length === 3)
    )
      for (const index of retained) {
        const foot: IHeel = feet[index]!;
        const raised: IAutoMovieMotionHumanBodyFitTypes.ITarget | undefined =
          raisedHeel(foot, foot.sole(preferredBones()));
        if (raised !== undefined) targets[index] = raised;
      }
    return balls.length === 0 ? targets : [...targets, ...balls];
  };

  function raisedHeel(
    foot: IHeel,
    sole: IAutoMovieMotionHumanFoot.ISocket[],
  ): IAutoMovieMotionHumanBodyFitTypes.ITarget | undefined {
    const lowest: IAutoMovieMotionHumanFoot.ISocket = sole.reduce((a, b) =>
      a.point.y <= b.point.y ? a : b,
    );
    if (sole[0]!.point.y <= lowest.point.y + HUMAN_FOOT_BEARING)
      return undefined;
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
}
