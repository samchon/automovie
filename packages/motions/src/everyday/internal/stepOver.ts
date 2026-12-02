import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStepOver,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { stepOverPath } from "./stepOverPath";
import { stepOverSwing } from "./stepOverSwing";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { HUMAN_POSTURE_KNEE } from "../../posture/internal/HUMAN_POSTURE_KNEE";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import { prepareHumanTrunkPosePivot } from "../../compose/internal/humanTrunkPosePivot";
import { prepareHumanTrunkPoseIncline } from "../../compose/internal/humanTrunkPoseIncline";
import { WALK_FOOT_STANCE_RISE } from "../../compose/locomotion/walkFootStance";
import { prepareHumanFrameFixedPoint } from "../../posture/internal/humanFramePreparePoint";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";
import { HUMAN_FOOT_SOCKETS } from "../../posture/internal/HUMAN_FOOT_SOCKETS";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { STAND_DROP } from "../../compose/locomotion/STAND_DROP";
import { WALK_LEAN } from "../../compose/locomotion/WALK_LEAN";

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
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStepOver.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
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
      prepareSmooth,
      rising,
      rocker,
      footAt,
      needed,
      advance,
    }: stepOverPath.IPlan = stepOverPath(context);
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
    // The pelvis goes halfway to the landed feet from TRANSFER[0] over
    // TRANSFER[1] of the action, then over the lead support during the
    // first half of the trail swing.
    const transfers: readonly [number, number, number, number] = [
      TRANSFER[0] * duration,
      TRANSFER[1] * duration,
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
    // The lowering a swinging leg needs to reach its landing with the knee
    // flexed no less than a planted leg's least flexion.
    const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
      prepareLowerHumanPosture(body)();
    const short: stepOverSwing.IScope["short"] =
      prepareHumanPostureShort(body)(HUMAN_POSTURE_KNEE);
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
    const trailLimb: AutoMovieHumanLimb =
      trail === "left" ? "leftLeg" : "rightLeg";
    const settle: number = Math.min(
      WALK_FOOT_STANCE_RISE,
      duration - windows[trail].end,
    );
    const settling: (t: number) => number = prepareSmooth(
      windows[trail].end,
      windows[trail].end + settle,
    );
    const swing: stepOverSwing.Swing = stepOverSwing({
      body,
      lead,
      trail,
      yaw,
      end,
      windows,
      heeled,
      prepareSmooth,
      footAt,
      needed,
      advance,
      short,
      requested,
      observe,
      forward,
    });
    const events: IAutoMovieMotionHumanActionPlan["events"] = [
        { name: "leadToeOff", ratio: share(windows[lead].start) },
        { name: "leadContact", ratio: share(windows[lead].end) },
        { name: "trailToeOff", ratio: share(windows[trail].start) },
        { name: "trailContact", ratio: share(windows[trail].end) },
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
    // Read before the trail's contact, the posture reads no landing pitch.
    const landed: number = Math.min(
      0,
      humanFootPitch(
        preparePosture(0)(windows[trail].end - CONTACT).limbs[trailLimb]!
          .rotation!,
      ),
    );
    const result: IAutoMovieMotionHumanActionPlan = {
      end: duration,
      events,
      contacts,
      posture: preparePosture(landed),
      preparePosture: (channels) => preparePosture(landed, channels),
    };
    return result;

    // The plan's posture, once the pitch the trail foot lands with is known.
    function preparePosture(
      landed: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanActionPlan["posture"] {
      const trailWindow: (typeof windows)[AutoMovieHumanSide] = windows[trail];
      const trailHeeled: (typeof heeled)[AutoMovieHumanSide] = heeled[trail];
      const leadHeeled: (typeof heeled)[AutoMovieHumanSide] = heeled[lead];
      const trailEnd: IAutoMovieVector3 = end[trail];
      const correct = swing(channels);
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
        if (
          footings[trail].planted &&
          clamped >= trailWindow.end &&
          settle > 0
        ) {
          const pitch: number = landed;
          if (pitch < 0)
            footings[trail].placement = trailHeeled(
              trailEnd,
              pitch * (1 - settling(clamped)),
            );
        }
        if (!footings[trail].planted) {
          // The lead forefoot carries the pelvis through the trailing knee's
          // deepest fold. The pelvis follows the rocker's ankle translation,
          // preserving the stance leg's reach while the trailing toes clear.
          const rested: IAutoMovieVector3 = footings[lead].placement.ankle;
          const placed: ReturnType<(typeof heeled)[AutoMovieHumanSide]> =
            leadHeeled(
              rested,
              -PUSH * rocker(footings[trail].placement.ankle.y),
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
          limbs[side === "left" ? "leftLeg" : "rightLeg"] = {
            point: f.placement.ankle,
            bend: knee,
            rotation: f.placement.rotation,
            ...(f.planted
              ? { planted: true, contact: { ...plantOffsets[side] } }
              : {}),
          };
        }
        const posture: IAutoMovieMotionHumanPosture = lower(
          pivot(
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
          ),
        );
        return correct(posture, clamped, footings, toes);
      };
    }
  }

  /*
   * Onset and duration of the first half of forward transfer, shares of the
   * crossing.
   */
  const TRANSFER: readonly [number, number] = [0.12, 0.38];

  /*
   * Seconds before the trail's contact at which its landing pitch is read: a
   * microsecond, inside the swing's last instant.
   */
  const CONTACT: number = 1e-6;
}
