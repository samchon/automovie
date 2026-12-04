import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../internal/arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareHumanArmTargetFromWrist } from "../../internal/arm-placement/prepareHumanArmTargetFromWrist";
import { prepareHangHands } from "../../compose/locomotion/prepareHangHands";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { HumanHand } from "../../posture/internal/HumanHand";
import { humanFrameForward } from "../../internal/floor-support/crawl/humanFrameForward";
import {
  prepareHumanHandTargetFrame,
} from "../../posture/internal/prepareHumanHandTargetFrame";
import { prepareHumanSampledTrajectory } from "../../internal/posture-curves/sampling/prepareHumanSampledTrajectory";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import type { ILadderAccessGrip } from "../../internal/climbing/ILadderAccessGrip";

/*
 * Seat each ladder grip of the access route on its staged point throughout its
 * window, including while another limb moves, and ease the hand onto and off it
 * over up to `SEAT` seconds outside the window, never past half the gap to that
 * hand's neighbouring grip. A rung grip uses the ladder climb's own hand
 * placement (`hangHands`); a rail grip wraps the upright bar with the
 * hand's grip frame, the elbow bent as hanging. A grip held behind the body, as
 * from the landing, keeps the support law's own held-hand fit, which already
 * meets its target; this is decided once per hold, at its middle.
 * Parameter body: The canonical motion body.
 * Parameter normal: World unit direction the gripping palm faces.
 * Parameter plan: The support law's plan of the route.
 * Parameter grips: The route's rung and rail grips and their windows.
 * Returns: The route's posture with the arms seated on their grips.
 */
export function seatLadderAccessGrips(
  body: IAutoMovieMotionHumanBody,
  normal: IAutoMovieVector3,
  plan: IAutoMovieMotionHumanActionPlan,
  grips: readonly ILadderAccessGrip[],
): Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture"> {
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const hands: ReturnType<typeof prepareHangHands> = prepareHangHands(body);
  const rung: ReturnType<typeof hands> = hands(normal);
  function rail(
    side: AutoMovieHumanSide,
  ): ReturnType<typeof prepareHumanHandTargetFrame> {
    return prepareHumanHandTargetFrame(body, side, normal, {
      surface: "grip",
      forward: { x: 0, y: side === "left" ? 1 : -1, z: 0 },
    });
  }
  const rails: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanHandTargetFrame>
  > = { left: rail("left"), right: rail("right") };
  const wrists: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanArmTargetFromWrist>
  > = {
    left: prepareHumanArmTargetFromWrist(
      HumanHand.prepareOffset(body, "left", "grip")().point,
    ),
    right: prepareHumanArmTargetFromWrist(
      HumanHand.prepareOffset(body, "right", "grip")().point,
    ),
  };
  const bends: Record<
    AutoMovieHumanSide,
    ReturnType<typeof AutoMovieMotionHumanBend.prepareHang>
  > = {
    left: AutoMovieMotionHumanBend.prepareHang(body, "left"),
    right: AutoMovieMotionHumanBend.prepareHang(body, "right"),
  };
  // The route's own wrist and elbow over an easing window, which the hand
  // eases from or into: solved here at knots AutoKnots places over the window
  // (Vitenti et al. 2024, arXiv:2412.13423) to the limb solver's millimetre
  // (`HUMAN_ARM_TRAJECTORY_TOLERANCE`) and read between them from a knot
  // trajectory (`prepareHumanSampledTrajectory`), so a read resolves no posture. The
  // wrist's rotation is taken in the hemisphere of its rotation at the
  // window's start, so its components stay continuous whatever order the
  // knots are solved in.
  function hand(
    side: AutoMovieHumanSide,
    start: number,
    end: number,
  ): (t: number) => number[] {
    function bonesAt(t: number): IAutoMovieResolvedBones {
      return body.poseResolution.resolveMap(resolve(plan.posture(t)).pose);
    }
    const atStart: IAutoMovieResolvedBones = bonesAt(start);
    const first: IAutoMovieQuaternion = atStart[ARMS[side].hand]!.worldRotation;
    return prepareHumanSampledTrajectory({
      start,
      end,
      sample: (t: number): number[] => {
        const bones: IAutoMovieResolvedBones =
          t === start ? atStart : bonesAt(t);
        const wrist: IAutoMovieResolvedBone = bones[ARMS[side].hand]!;
        const elbow: IAutoMovieResolvedBone = bones[ARMS[side].lower]!;
        const q: IAutoMovieQuaternion = wrist.worldRotation;
        const sign: number =
          q.x * first.x + q.y * first.y + q.z * first.z + q.w * first.w < 0
            ? -1
            : 1;
        return [
          wrist.worldPosition.x,
          wrist.worldPosition.y,
          wrist.worldPosition.z,
          sign * q.x,
          sign * q.y,
          sign * q.z,
          sign * q.w,
          elbow.worldPosition.x,
          elbow.worldPosition.y,
          elbow.worldPosition.z,
        ];
      },
      tolerance: {
        kind: "absolute",
        absolute: HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000,
      },
      step: HUMAN_ARM_TRAJECTORY_STEP,
    });
  }
  function schedule(side: AutoMovieHumanSide): ISeat[] {
    const own: ILadderAccessGrip[] = grips.filter(
      (grip: ILadderAccessGrip): boolean => grip.side === side,
    );
    return own.flatMap((grip: ILadderAccessGrip, index: number): ISeat[] => {
      const start: number = grip.window.start * plan.end;
      const end: number = grip.window.end * plan.end;
      const before: number =
        index === 0 ? 0 : own[index - 1]!.window.end * plan.end;
      const after: number =
        index === own.length - 1
          ? plan.end
          : own[index + 1]!.window.start * plan.end;
      // A grip the body holds behind its shoulder, as it does from the landing,
      // keeps the support law's own held-hand fit, which meets the target.
      const middle: IAutoMovieMotionHumanPosture = plan.posture(
        (start + end) / 2,
      );
      const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
        resolve(middle).pose,
      )[ARMS[side].upper]!.worldPosition;
      const behind: boolean =
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(grip.point, shoulder),
          humanFrameForward(middle.yaw),
        ) < 0;
      if (behind) return [];
      const prepare: number = Math.min(SEAT, (start - before) / 2);
      const leave: number = Math.min(SEAT, (after - end) / 2);
      return [
        {
          grip,
          start,
          end,
          prepare,
          leave,
          onto: hand(side, start - prepare, start),
          off: hand(side, end, end + leave),
          target: (grip.rung === undefined
            ? rung
            : hands(
                grip.rung.normal,
                AutoMovieEngineVector3.scale(grip.rung.axis, -1),
              ))(side),
        },
      ];
    });
  }
  const tracks: Record<AutoMovieHumanSide, ISeat[]> = {
    left: schedule("left"),
    right: schedule("right"),
  };
  // A seat holds the hand from `start - prepare` to `end + leave`, the end out.
  // The windows of one hand are in order and do not meet, so the seat is the
  // last one opened at `t`, if `t` is before its close.
  function index(side: AutoMovieHumanSide): (t: number) => ISeat | undefined {
    const seats: readonly ISeat[] = tracks[side];
    const opened: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        seats.length,
        (i: number): number => seats[i]!.start - seats[i]!.prepare,
      );
    return (t: number): ISeat | undefined => {
      const seat: ISeat | undefined = seats[opened(t) - 1];
      return seat !== undefined && t < seat.end + seat.leave ? seat : undefined;
    };
  }
  const activeTrack: Record<AutoMovieHumanSide, ReturnType<typeof index>> = {
    left: index("left"),
    right: index("right"),
  };

  function preparePosture(
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const read: IAutoMovieMotionHumanActionPlan.Read =
      channels === undefined
        ? plan.posture
        : (plan.preparePosture?.(channels) ?? plan.posture);
    const sides: AutoMovieHumanSide[] = (["left", "right"] as const).filter(
      (side: AutoMovieHumanSide): boolean =>
        channels === undefined || channels.includes(ARMS[side].limb),
    );
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = read(
        t,
        projection,
        evaluation,
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      for (const side of sides) {
        const arm: AutoMovieHumanLimb = ARMS[side].limb;
        const active: ISeat | undefined = activeTrack[side](t);
        if (active === undefined) continue;
        const target: IAutoMovieHumanLimbGoal = active.grip.rail
          ? wrists[side](
              rails[side](posture).place(active.grip.point),
              bends[side](posture),
            )
          : active.target(posture, active.grip.point);
        if (active.start <= t && t < active.end) {
          limbs[arm] = { ...target, planted: true };
          continue;
        }
        const weight: number = share(
          t < active.start
            ? 1 - (active.start - t) / active.prepare
            : 1 - (t - active.end) / active.leave,
        );
        if (weight === 0) continue;
        const c: number[] = (t < active.start ? active.onto : active.off)(t);
        const wrist: IAutoMovieVector3 = { x: c[0]!, y: c[1]!, z: c[2]! };
        const turned: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.normalize({
            x: c[3]!,
            y: c[4]!,
            z: c[5]!,
            w: c[6]!,
          });
        const elbow: IAutoMovieVector3 = { x: c[7]!, y: c[8]!, z: c[9]! };
        limbs[arm] = {
          ...target,
          point: AutoMovieEngineVector3.prepareLerp(
            wrist,
            target.point,
          )(weight),
          rotation: AutoMovieEngineQuaternion.prepareSlerp(
            turned,
            target.rotation!,
          )(weight),
          bend: AutoMovieEngineVector3.prepareLerp(elbow, target.bend!)(weight),
        };
      }
      return { ...posture, limbs };
    };
  }
  return { posture: preparePosture(), preparePosture };
}

/*
 * Each arm's hand, forearm and upper-arm bones and its limb.
 */
const ARMS: Record<
  AutoMovieHumanSide,
  { hand: number; lower: number; upper: number; limb: AutoMovieHumanLimb }
> = {
  left: {
    hand: AutoMovieEngineBoneIndex.leftHand,
    lower: AutoMovieEngineBoneIndex.leftLowerArm,
    upper: AutoMovieEngineBoneIndex.leftUpperArm,
    limb: "leftArm",
  },
  right: {
    hand: AutoMovieEngineBoneIndex.rightHand,
    lower: AutoMovieEngineBoneIndex.rightLowerArm,
    upper: AutoMovieEngineBoneIndex.rightUpperArm,
    limb: "rightArm",
  },
};

/*
 * The longest easing onto or off a grip outside its window, seconds
 * (provisional).
 */
const SEAT: number = 0.12;

/*
 * A grip with its window and easing in plan seconds.
 */
interface ISeat {
  /*
   * The prepared grip writer of this hand for this rung.
   */
  target: ReturnType<ReturnType<ReturnType<typeof prepareHangHands>>>;

  /*
   * The grip.
   */
  grip: ILadderAccessGrip;

  /*
   * Its window's start, seconds.
   */
  start: number;

  /*
   * Its window's end, seconds.
   */
  end: number;

  /*
   * The easing onto it before the start, seconds.
   */
  prepare: number;

  /*
   * The easing off it after the end, seconds.
   */
  leave: number;

  /*
   * The route's wrist position, wrist rotation and elbow position over the
   * easing onto the grip (`hand`).
   */
  onto: (t: number) => number[];

  /*
   * The same over the easing off it.
   */
  off: (t: number) => number[];
}
