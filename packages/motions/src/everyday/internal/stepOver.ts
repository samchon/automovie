import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionName,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionParams,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { motionManner } from "../../compose/internal/motionManner";
import { prepareHumanTrunkPoseIncline } from "../../internal/trunk-pose/prepareHumanTrunkPoseIncline";
import { prepareHumanTrunkPosePivot } from "../../internal/trunk-pose/prepareHumanTrunkPosePivot";
import { STAND_DROP } from "../../internal/locomotion/STAND_DROP";
import { WALK_FOOT_STANCE_RISE } from "../../internal/walk-foot-contacts/WALK_FOOT_STANCE_RISE";
import { WALK_LEAN } from "../../internal/locomotion/WALK_LEAN";
import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { prepareReadPreparedScalar } from "../../internal/prepared-track-sampling/prepareReadPreparedScalar";
import { HUMAN_FOOT_SOCKETS } from "../../internal/foot-support/HUMAN_FOOT_SOCKETS";
import { HUMAN_POSTURE_KNEE } from "../../internal/body-kinematics/HUMAN_POSTURE_KNEE";
import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { humanFootPitch } from "../../internal/foot-support/humanFootPitch";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { prepareHipJoints } from "../../internal/rider-placement/equestrian/prepareHipJoints";
import { prepareHumanFootOffset } from "../../internal/jump/prepareHumanFootOffset";
import { prepareHumanFrameFixedPoint } from "../../internal/jump/prepareHumanFrameFixedPoint";
import { prepareHumanFramePoint } from "../../internal/reference-frames/prepareHumanFramePoint";
import { prepareHumanPostureShort } from "../../internal/jump/prepareHumanPostureShort";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import type { HumanObstacle } from "./HumanObstacle";
import { prepareHumanObstacle } from "./prepareHumanObstacle";
import { stepOverLeadClearance } from "../../internal/obstacle-clearance/stepOverLeadClearance";
import { stepOverPath } from "./stepOverPath";
import { stepOverSwing } from "./stepOverSwing";

/*
 * Stepping over a low obstacle placed in the scene, a kerb or a hurdle
 * (`HumanObstacle`), from standing in front of it: the lead foot lifts over it
 * and lands beyond, then the trail foot follows and lands beside it, both feet
 * clearing the obstacle's top.
 *
 * The goals are footprints and clearance: each swinging foot takes the shortest
 * path from its footprint to its landing that keeps every sole point over the
 * obstacle at least `MARGIN` above its top and every other one on or above the
 * floor, the taut string over the obstacle (`AutoMovieMotionHumanClearance`),
 * travelled on minimum-jerk progress. Patla and Rietdyk (1993, Gait Posture
 * 1:45) found that the lead toe clears an obstacle by a roughly constant margin
 * whatever its height, so the lift grows with the obstacle and the margin does
 * not; 0.1 m is the margin used for the lead foot (provisional, of the order
 * they report); the trail foot clears it by 146 mm, the trailing toe's mean
 * clearance whatever the obstacle's height (Chou and Draganich 1997, J Biomech
 * 30:331). The lead foot lifts its toes by up to `TOE_UP` as they pass over the
 * near side and is level again once its heel does, so the toe clears the edge
 * with the ankle and the knee lower than a level foot would need; where the
 * ankle cannot take the planned pitch and the toes droop, the ankle is raised
 * until every sole point clears. The lead toes extend through the pitch the
 * unloaded ankle cannot supply. The trailing ankle clears the measured sole
 * radius and its foot turns forward in mid-swing. The lead foot lands so the
 * obstacle's middle falls at mid-swing, at least one tenth of a foot length
 * beyond the far side and no farther than the legs' stride allows; the trail
 * foot lands beside it at the body's rest separation, stepping down onto its
 * ball where its unloaded ankle cannot hold it level under the shank, and its
 * plant sets the heel down about that ball over a walk's settle
 * (`walkFootStance.RISE`).
 *
 * While the lead foot swings, the trail foot rises on its ball by `PUSH`, the
 * forefoot rocker of a stance foot the body passes over (Perry and Burnfield),
 * and the pelvis rises with it as far as it lifts that ankle, so the lead hip
 * stands higher over the obstacle; the trail foot later leaves from that pitch
 * and levels by the time its toe reaches the near side. The pelvis stays back
 * over the trail foot until the lead foot is crossing, moves halfway between
 * the feet by the double support and over the landed feet while the trail foot
 * swings, each leg on a minimum-jerk path. The supporting lead heel rises with
 * the trailing ankle's clearance so the folded trailing knee keeps its range.
 * The pelvis is lowered wherever a planted leg could not reach its foot, and
 * over the second half of each swing toward where the swinging leg will reach
 * its landing, so it has come down when the foot lands instead of dropping at
 * the contact; over the first half the swinging leg lets go of the lowering it
 * asked where it left, so the pelvis does not rise at the toe-off.
 *
 * Time scales with leg length by dynamic similarity (Alexander 1984): the whole
 * action takes `2.4 sqrt(l / walkRoot.REFERENCE_HIP)` seconds for a hip height
 * `l` (provisional: a deliberate two-step crossing near 1 s a step for an
 * adult) times the manner's tempo, the lead swinging over 8 to 42 % and the
 * trail over 50 to 82 %, the pelvis transferring over the supporting lead leg
 * by trail mid-swing so the trailing hip and knee can flex through clearance
 * (Chou and Draganich 1997, J Biomech 30:331).
 *
 * The obstacle lies ahead along the performer's heading; its near side must lie
 * past both toes as entered and within one leg length of the feet, and its
 * height at most 0.55 of the hip height (provisional, near the hip flexion a
 * standing step can use), otherwise the step is refused with the limits.
 * Events: `leadToeOff`, `leadContact`, `trailToeOff`, `trailContact`.
 */
export namespace stepOver {
  /** The crossing law and its native source, prepared only for fitted tracks. */
  export interface IPrepared extends IAutoMovieMotionHumanActionPlan {
    /** Bind a lead clearance fit for this instance of authored curve placement. */
    prepareTrackSource(): ITrackSource;
  }

  /** Continuous raw postures and their lead clearance observations. */
  export interface ITrackSource {
    /** The only foot whose authored goals depend on clearance refinement. */
    readonly lead: AutoMovieHumanSide;

    /** Raw posture at an action second after the constraints observed so far. */
    read: IAutoMovieMotionHumanActionPlan["posture"];

    /** A preparation-local version of the lead shape at this exact second. */
    revision(t: number): number;

    /** Include a newly observed lead constraint before fitting a fresh curve. */
    refine(error: unknown): boolean;

    /** Prepare the lead toe's own clock if a coupled position fit is insufficient. */
    stabilizeToes(side: AutoMovieHumanSide): readonly number[] | undefined;
  }

  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "stepOver";

  /*
   * Cancel table: a crossing completes before anything else.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    stand: [
      {
        window: { start: "trailContact", end: 1 },
        kind: "inertialize",
        entry: 0,
      },
    ],
    walk: [
      {
        window: { start: "trailContact", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
  };

  /*
   * How far the lead foot lifts its toes as they pass over the obstacle's near
   * side, degrees toes-up (provisional): the toe clears the edge with the ankle
   * lower than a level foot's would be.
   */
  export const TOE_UP: number = 35;

  /*
   * How far the trail foot rises on its ball while the pelvis leaves it during
   * the lead swing, degrees toes-down (provisional, the forefoot rocker of a
   * stance foot the body passes over, Perry and Burnfield).
   */
  export const PUSH: number = 30;

  /*
   * Sole clearance over the obstacle's top, metres (provisional; Patla and
   * Rietdyk 1993).
   */
  export const MARGIN: number = 0.1;

  /*
   * Sole clearance of the trail foot over the obstacle's top, metres: the
   * trailing toe clears obstacles by 146 mm on average whatever their height
   * (Chou and Draganich 1997, J Biomech 30:331).
   */
  export const TRAIL: number = 0.146;

  /*
   * Plan a step over.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the prop declares no edge or depth, or the
   * obstacle is too far, behind, too high or too deep to cross in one step.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanActionParams["stepOver"]
    >,
    clock: stepOverPath.IClock = stepOverPath.measure(
      context.body.measure.hipHeight,
      motionManner(context, context.params.manner).tempo,
    ),
    obstacle: HumanObstacle.IObstacle = prepareHumanObstacle(
      context, context.params.obstacle,
    )(context.entry.posture.root),
  ): IPrepared {
    const {
      body,
      lead,
      trail,
      yaw,
      feet,
      rest,
      end,
      flat,
      duration,
      windows,
      heeled,
      landingRocker,
      prepareSmooth,
      rising,
      rocker,
      footAt,
      needed,
      advance,
    }: stepOverPath.IPlan = stepOverPath(context, clock, obstacle);
    // The pelvis: from over the start to over the end, lowered where a planted leg needs it.
    const framePoint: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw });
    const centre: IAutoMovieVector3 = framePoint({
      x: (rest.left + rest.right) / 2,
      y: 0,
      z:
        (body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z +
          body.rest[AutoMovieEngineBoneIndex.rightFoot]!.z) /
        2,
      });
    const startRoot: IAutoMovieVector3 = context.entry.posture.root;
    const forward: IAutoMovieVector3 = framePoint({ x: 0, y: 0, z: 1 });
    const endMid: IAutoMovieVector3 = {
      x: (end.left.x + end.right.x) / 2 - centre.x,
      y: (end.left.y + end.right.y) / 2 - body.measure.ankleHeight - STAND_DROP,
      z: (end.left.z + end.right.z) / 2 - centre.z,
    };
    // The trail foot's heel rise lifts the pelvis as far as it lifts that
    // ankle, so the trail leg stands as straight as at the start while the
    // lead foot crosses, and the lift is shed as the trail foot swings.
    const hike: number =
      heeled[trail](feet[trail], -PUSH).ankle.y -
      flat[trail](feet[trail]).ankle.y;
    const trailMiddle: number =
      (windows[trail].start + windows[trail].end) / 2;
    const released: (t: number) => number = prepareSmooth(
      windows[trail].start,
      trailMiddle,
    );
    function hiked(t: number): number {
      return rising(t) * (1 - released(t));
    }
    // The pelvis goes halfway to the landed feet from just after lead toe-off
    // to trail toe-off, then over the lead support during the
    // first half of the trail swing.
    const transfer: number = windows[lead].start +
      TRANSFER * (windows[lead].end - windows[lead].start);
    const transfers: readonly [number, number, number, number] = [
      transfer,
      windows[trail].start - transfer,
      windows[trail].start,
      trailMiddle - windows[trail].start,
    ];
    const { share: jerk }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function rootAt(t: number): IAutoMovieVector3 {
      const s: number =
        0.5 * jerk((t - transfers[0]) / transfers[1]) +
        0.5 * jerk((t - transfers[2]) / transfers[3]);
      return {
        x: startRoot.x + (endMid.x - startRoot.x) * s,
        y: startRoot.y + (endMid.y - startRoot.y) * s + hike * hiked(t),
        z: startRoot.z + (endMid.z - startRoot.z) * s,
      };
    }

    const inclined: IAutoMovieMotionHumanTrunk.IInclineResult =
      prepareHumanTrunkPoseIncline()(body.upright.joints, WALK_LEAN);
    const relaxed: IAutoMovieMotionHumanPosture["joints"] = body.relaxed;
    const lower = prepareSupport();
    const pivot: ReturnType<typeof prepareHumanTrunkPosePivot> =
      prepareHumanTrunkPosePivot(body);
    const knees: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanFrameFixedPoint>
    > = {
      left: prepareHumanFrameFixedPoint(yaw, {
        ...body.rest[AutoMovieEngineBoneIndex.leftLowerLeg]!,
        z: body.rest[AutoMovieEngineBoneIndex.leftLowerLeg]!.z + 1,
      }),
      right: prepareHumanFrameFixedPoint(yaw, {
        ...body.rest[AutoMovieEngineBoneIndex.rightLowerLeg]!,
        z: body.rest[AutoMovieEngineBoneIndex.rightLowerLeg]!.z + 1,
      }),
    };
    const plantOffsets: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: prepareHumanFootOffset(body, "left", "mtp")(),
      right: prepareHumanFootOffset(body, "right", "mtp")(),
    };
    const trailBall = prepareHumanFootOffset(body, trail, "ball");
    // The bone of each of a foot's sockets, once each, in the sockets' order.
    function sockets(
      side: AutoMovieHumanSide,
    ): readonly AutoMovieHumanoidBone[] {
      const [heel, ball, toe]: AutoMovieHumanoidBone[] =
        HUMAN_FOOT_SOCKETS.map(
          (socket): AutoMovieHumanoidBone =>
            body.surfaces.sockets[
              `${socket}${side === "left" ? "Left" : "Right"}`
            ].bone,
        );
      return [
        heel!,
        ...(ball !== heel ? [ball!] : []),
        ...(toe !== heel && toe !== ball ? [toe!] : []),
      ];
    }
    const requested: Record<
      AutoMovieHumanSide,
      readonly AutoMovieHumanoidBone[]
    > = {
      left: sockets("left"),
      right: sockets("right"),
    };
    const observe: Record<
      AutoMovieHumanSide,
      IHumanPoseBones
    > = {
      left: preparePoseBones(body, requested.left),
      right: preparePoseBones(body, requested.right),
    };
    function share(t: number): number {
      return t / duration;
    }

    // The pitch the trail foot meets the floor with on its ball, read once
    // from the plan's own posture at the trail's contact; its plant then
    // sets the heel down over a walk's settle onto a flat stop
    // (`walkFootStance.RISE`), turning about the same ball.
    const settle: number = Math.min(
      WALK_FOOT_STANCE_RISE,
      duration - windows[trail].end,
    );
    const settling: (t: number) => number =
      settle > 0
        ? prepareSmooth(windows[trail].end, windows[trail].end + settle)
        : (): number => 0;
    const { correct: swing, touchdown: landed }: stepOverSwing.IPrepared =
      stepOverSwing({
        body,
        lead,
        trail,
        yaw,
        end,
        windows,
        landingRocker,
        prepareSmooth,
        footAt,
        needed,
        advance,
        requested,
        observe,
        forward,
        arrival: preparePosture(0)(windows[trail].end),
      });
    const events: IAutoMovieMotionHumanActionPlan["events"] = [
      { name: "leadToeOff", time: windows[lead].start },
      { name: "leadContact", time: windows[lead].end },
      { name: "trailToeOff", time: windows[trail].start },
      { name: "trailContact", time: windows[trail].end },
    ];
    // Each foot plants before its swing and on the landing surface after it.
    const contacts: IAutoMovieMotionHumanContactWindow[] = [lead, trail].flatMap(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow[] => [
          {
            part: `${side}Foot`,
            kind: "plant",
            start: 0,
            end: share(windows[side].start),
            support: HumanSupportFrame.contact(context, `${side}Foot`),
          },
          {
            part: `${side}Foot`,
            kind: "plant",
            start: share(windows[side].end),
            end: 1,
            support:
              context.params.onto === undefined
                ? HumanSupportFrame.contact(context, `${side}Foot`)
                : { kind: "prop", subject: context.params.onto.prop },
          },
        ],
    );
    const result: IPrepared = {
      end: duration,
      events,
      contacts,
      posture: preparePosture(landed, swing),
      preparePosture: (channels) => preparePosture(landed, swing, channels),
      prepareTrackSource,
    };
    return result;

    // Native tracks prepare a continuous envelope before curve refinement.
    // A newly observed sole constrains the entire span it sits within, so
    // subsequent keys use a single revised curve rather than a local bump.
    function prepareTrackSource(): ITrackSource {
      const leadLimb: `${AutoMovieHumanSide}Leg` = `${lead}Leg`;
      const measured: IAutoMovieMotionHumanActionPlan["posture"] =
        preparePosture(landed, swing, [leadLimb]);
      const lift: ReturnType<typeof stepOverLeadClearance> = stepOverLeadClearance(
        windows[lead],
        (t: number): number => measuredLift(measured, t),
      );
      const read = preparePosture(landed, (channels) =>
        swing(channels, lift.at),
      );
      let stabilized: boolean = false;
      let repair = preparePosture(
        landed,
        (channels) => swing(channels, lift.at, true),
        [leadLimb],
      );
      const source: ITrackSource = {
        lead,
        read,
        revision(t: number): number {
          const { start, end } = windows[lead];
          if (t < start || t >= end) return 0;
          return 1 + 2 * lift.revision(t) + (stabilized ? 1 : 0);
        },
        refine(error: unknown): boolean {
          if (!(error instanceof stepOverSwing.LeadClearanceRefusal)) return false;
          return lift.include(error.time, measuredLift(repair, error.time));
        },
        stabilizeToes(side: AutoMovieHumanSide): readonly number[] | undefined {
          if (side !== lead || stabilized) return undefined;
          stabilized = true;
          // Prepare the compensating toe extension on the sole's measured
          // height clock. Keep the toe at rest when the lead foot leaves or
          // returns to its flat plant. The actual sole is checked with this
          // same angle both at rest and while its ankle height is corrected.
          const bone: `${AutoMovieHumanSide}Toes` = `${lead}Toes`;
          const toe = prepareReadPreparedScalar(
            prepareHumanCurve({
              type: "scalar",
              keys: lift.times.map((time, i) =>
                i === 0 || i === lift.times.length - 1
                  ? { type: "stop", time, value: 0 }
                  : { type: "pass", time, value: repair(time).joints[bone]?.[0] ?? 0 },
              ),
            }),
          );
          source.read = preparePosture(landed, (channels) =>
            swing(channels, lift.at, false, toe),
          );
          repair = preparePosture(
            landed,
            (channels) => swing(channels, lift.at, true, toe),
            [leadLimb],
          );
          return lift.times;
        },
      };
      return source;

      function measuredLift(
        poseAt: IAutoMovieMotionHumanActionPlan["posture"],
        t: number,
      ): number {
        return Math.max(
          0,
          poseAt(t).limbs[leadLimb]!.point.y - footAt[lead](t).placement.ankle.y,
        );
      }
    }

    // The plan's posture, once the pitch the trail foot lands with is known.
    function preparePosture(
      landed: number,
      swing?: stepOverSwing.Swing,
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanActionPlan["posture"] {
      const trailWindow: (typeof windows)[AutoMovieHumanSide] = windows[trail];
      const leadHeeled: (typeof heeled)[AutoMovieHumanSide] = heeled[lead];
      const trailEnd: IAutoMovieVector3 = end[trail];
      const correct = swing?.(channels);
      return (
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        // The last instant of the action is read by clamping.
        const clamped: number = Math.min(duration, Math.max(0, t));
        const root: IAutoMovieVector3 = rootAt(clamped);
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
        const toes: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
        const footings: Record<
          AutoMovieHumanSide,
          ReturnType<(typeof footAt)[AutoMovieHumanSide]>
        > = {
          left: footAt.left(clamped),
          right: footAt.right(clamped),
        };
        const trailLanded: boolean = clamped >= trailWindow.end;
        if (trailLanded && landed < 0)
          footings[trail].placement = landingRocker(
            trailEnd,
            landed * (1 - settling(clamped)),
          );
        if (!footings[trail].planted) {
          // The lead forefoot carries the pelvis through the trailing knee's
          // deepest fold. The pelvis follows the rocker's ankle translation,
          // preserving the stance leg's reach while the trailing toes clear.
          const rested: IAutoMovieVector3 = footings[lead].placement.ankle;
          const placed: ReturnType<(typeof heeled)[AutoMovieHumanSide]> =
            leadHeeled(
              rested,
              -PUSH * rocker(footings[trail].placement.ankle.y, clamped),
            );
          root.x += placed.ankle.x - rested.x;
          root.y += placed.ankle.y - rested.y;
          root.z += placed.ankle.z - rested.z;
          footings[lead].placement = placed;
        }
        for (const side of ["left", "right"] as const) {
          const f: ReturnType<(typeof footAt)[AutoMovieHumanSide]> =
            footings[side];
          const knee: IAutoMovieVector3 = knees[side](root);
          // A foot on its ball extends its toes so they stay on the floor.
          toes[side] = Math.max(0, -humanFootPitch(f.placement.rotation));
          const contact: IAutoMovieVector3 = side === trail && trailLanded
            ? trailBall(toes[trail])
            : plantOffsets[side];
          limbs[side === "left" ? "leftLeg" : "rightLeg"] = {
            point: f.placement.ankle,
            bend: knee,
            rotation: f.placement.rotation,
            ...(f.planted
              ? { planted: true, contact: { ...contact } }
              : {}),
          };
        }
        const posed: IAutoMovieMotionHumanPosture = pivot(
          {
            root,
            yaw,
            pitch: 0,
            roll: 0,
            joints: {
              ...relaxed,
              ...structuredClone(inclined.joints),
              leftToes: [toes.left, 0, 0],
              rightToes: [toes.right, 0, 0],
            },
            limbs,
          },
          { pitch: inclined.pitch, roll: 0 },
        );
        const hips = lower(posed, clamped, footings);
        return correct?.(posed, clamped, footings, toes, hips) ?? posed;
      };
    }

    // Prepare the departure and arrival demands separately from live hips.
    function prepareSupport(): (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      footings: Record<
        AutoMovieHumanSide,
        ReturnType<(typeof footAt)[AutoMovieHumanSide]>
      >,
    ) => Record<AutoMovieHumanSide, IAutoMovieVector3> {
      const hipsAt = prepareHipJoints(body);
      const short = prepareHumanPostureShort(body)(HUMAN_POSTURE_KNEE);
      const width: number = 4 * AutoMovieEngineFilmTolerance.REFINEMENT;
      const lesser = AutoMovieEngineMotionSampling.prepareSmoothMinimum(width);
      const leadSupport = prepareFootSupport(lead);
      const trailSupport = prepareFootSupport(trail);
      return (
        posture,
        t,
        footings,
      ): Record<AutoMovieHumanSide, IAutoMovieVector3> => {
        const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsAt(
          posture.root,
          humanPostureHeading(posture),
          posture.joints.hips,
        );
        const a: ISupportDemand = leadSupport(
          hips[lead],
          t,
          footings[lead].placement.ankle,
        );
        const b: ISupportDemand = trailSupport(
          hips[trail],
          t,
          footings[trail].placement.ankle,
        );
        const both: number = -lesser(0, lesser(-a.drop, -b.drop));
        // Round the change of limiting support on the side that preserves
        // knee flexion. The swinging foot keeps the same reach demand at
        // either contact and gives it up at mid-swing with zero rate.
        const drop: number = a.weight < 1
          ? both + (1 - a.weight) * (-lesser(0, -b.drop) - both)
          : both + (1 - b.weight) * (-lesser(0, -a.drop) - both);
        posture.root.y -= drop;
        hips.left.y -= drop;
        hips.right.y -= drop;
        return hips;
      };

      function prepareFootSupport(side: AutoMovieHumanSide): (
        hip: IAutoMovieVector3,
        t: number,
        ankle: IAutoMovieVector3,
      ) => ISupportDemand {
        const { start, end: stop } = windows[side];
        const middle: number = (start + stop) / 2;
        const departure: IAutoMovieVector3 = footAt[side](
          start,
        ).placement.ankle;
        const landing: IAutoMovieVector3 = end[side];
        const leaving = prepareSmooth(start, middle);
        const arriving = prepareSmooth(middle, stop);
        const trailing: boolean = side === trail;
        return (hip, t, ankle): ISupportDemand => {
          let point: IAutoMovieVector3 = ankle;
          let weight: number = 1;
          if (t >= start) {
            if (t < middle) {
              point = departure;
              weight = 1 - leaving(t);
            } else if (t < stop) {
              point = landing;
              weight = arriving(t);
            } else if (trailing) {
              // Keep the same reach through ball contact and heel settling.
              point = landing;
            }
          }
          // Outside the horizontal reach, lowering cannot help. Clip that
          // deficit below the soft support joins before combining demands.
          return { drop: Math.max(-2 * width, short(hip, point)), weight };
        };
      }
    }
  }

  /*
   * Delay from lead toe-off to forward transfer, as a share of the lead swing.
   * The original 12% crossing onset was 4% after toe-off in a 34% swing.
   */
  const TRANSFER: number = 0.04 / 0.34;
}

/** The root lowering a foothold needs and how much support it supplies. */
interface ISupportDemand {
  drop: number;
  weight: number;
}
