import { meetHumanSeatedReachGoal } from "../../internal/seated-reach/meetHumanSeatedReachGoal";
import { HUMAN_SEATED_REACH_SPINE } from "../../internal/seated-reach/HUMAN_SEATED_REACH_SPINE";
import { measureHumanSeatedReachNeed } from "../../internal/seated-reach/measureHumanSeatedReachNeed";
import { prepareHumanSeatedReachPose } from "../../internal/seated-reach/prepareHumanSeatedReachPose";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanSeatedReach,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMovieResolveMutualGoal,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TARGET_DEFAULTS } from "../../compose/internal/HUMAN_TARGET_DEFAULTS";
import { prepareHumanTimingAimed } from "../../compose/internal/prepareHumanTimingAimed";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

import { handshakeOffer } from "./handshakeOffer";

/*
 * The meeting of a handshake (`motionMeeting`): one record for both
 * partners, the single owner of where the two palms meet, of the line the first
 * partner's fingers point along, and of each partner's seat. The point is
 * `handshakeOffer.point` between the two acting shoulders; a seated pair whose
 * arms alone cannot meet leans its trunks forward over the seat by the least
 * common share of each one's room that lets them (`HumanSeatedReach.goal`, Chan
 * and Dubey 1995), and a pair even the full lean cannot bring together is
 * refused with the offer's own refusal.
 */
export namespace handshakeMeeting {
  /*
   * The role both partners take.
   */
  export const ROLE: string = "shaker";

  /*
   * The meeting kind of a handshake.
   * Parameter props: The shaking hand, the pump's amplitude, the shake's seconds
   * and the acting arm of a partner for the mutual goal.
   * Returns: The kind: contacts `meet` (the palms' point) and `along` (that
   * point plus the first ordered partner's finger direction, a unit vector).
   */
  export function kind(props: IKindProps): IAutoMovieMotionMeetingKind {
    const upperArm: number = AutoMovieEngineBoneIndex[`${props.side}UpperArm`];
    function shoulder(role: IAutoMovieMotionMeetingRole): IAutoMovieVector3 {
      return role.bones[upperArm]!.worldPosition;
    }
    const aimed: ReturnType<typeof prepareHumanTimingAimed> =
      prepareHumanTimingAimed(0);
    return {
      name: `handshake-${props.side}`,
      roles: [ROLE, ROLE],
      contacts: {
        meet: HUMAN_TARGET_DEFAULTS.ahead,
        along: HUMAN_TARGET_DEFAULTS.ahead,
      },
      place: (
        roles: readonly IAutoMovieMotionMeetingRole[],
      ): Record<string, IAutoMovieVector3> => {
        const point: ReturnType<typeof handshakeOffer.preparePoint> =
          handshakeOffer.preparePoint(
            roles[0]!.body,
            roles[1]!.body,
            props.side,
            props.pump,
          );
        const met: handshakeOffer.IMeeting = meetHumanSeatedReachGoal<
          handshakeOffer.ISide,
          handshakeOffer.IMeeting
        >(
          [roles[0]!, roles[1]!],
          [
            { shoulder: shoulder(roles[0]!) },
            { shoulder: shoulder(roles[1]!) },
          ],
          point,
        );
        return {
          meet: met.point,
          along: AutoMovieEngineVector3.add(met.point, met.fingers),
        };
      },
      timing: (
        role: IAutoMovieMotionMeetingRole,
      ): IAutoMovieMotionMeetingTiming => {
        const reach: number = aimed(
          props.arm(role.body)(shoulder(role)).reach,
        );
        return { ready: reach, stroke: reach, relax: reach + props.shake };
      },
    };
  }

  /*
   * What one partner reads of the meeting: the point with its own finger line,
   * and how far its trunk leans to reach the point.
   */
  export interface IRead {
    /*
     * The point and this partner's finger line, world.
     */
    meeting: handshakeOffer.IMeeting;

    /*
     * The trunk's forward lean, a share of its seated joints' rooms
     * (`HumanSeatedReach.need`); none standing.
     */
    lean: IReadLean;
  }

  /*
   * One partner's reading of the shared meeting.
   * Parameter context: The partner's action context.
   * Parameter side: The shaking hand.
   * Parameter phases: The pump's amplitude, metres, and the shake's seconds.
   * Parameter arm: The acting arm of a partner for the mutual goal.
   * Returns: The point, this partner's finger line and its lean.
   */
  export function read(
    context: IAutoMovieMotionHumanActionContext<IReadContext>,
    side: AutoMovieHumanSide,
    phases: IReadPhases,
    arm: (
      body: IAutoMovieMotionHumanBody,
    ) => (shoulder: IAutoMovieVector3) => IAutoMovieResolveMutualGoal.ISide,
  ): IRead {
    const shared: IAutoMovieMotionMeeting = context.meeting(
      kind({ side, pump: phases.pump, shake: phases.shake, arm }),
      ROLE,
      { role: ROLE, subject: context.params.partner },
    );
    const placed: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint(shared.frame);
    const point: IAutoMovieVector3 = placed(shared.contacts.meet!);
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      placed(shared.contacts.along!),
      point,
    );
    const seated: boolean = context.entry.supports.some(
      (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        support.kind === "seat",
    );
    const requested: readonly AutoMovieHumanoidBone[] = [
      `${side}UpperArm`,
      ...(seated
        ? ([
            "hips",
            "chest",
            "neck",
            "leftUpperLeg",
            "leftLowerLeg",
            ...HUMAN_SEATED_REACH_SPINE,
          ] as const)
        : []),
    ];
    const bones: IAutoMovieResolvedBones = preparePoseBones(
      context.body,
      requested,
    )(context.entry.pose);
    const upperArm: number = AutoMovieEngineBoneIndex[`${side}UpperArm`];
    const shoulder: IAutoMovieVector3 = bones[upperArm]!.worldPosition;
    return {
      meeting: {
        point,
        fingers:
          shared.roles[0]?.subject === context.subject
            ? along
            : AutoMovieEngineVector3.scale(along, -1),
      },
      lean: measureHumanSeatedReachNeed(
        {
          name: ROLE,
          subject: context.subject,
          body: context.body,
          posture: context.entry.posture,
          bones,
          seated,
        },
        shoulder,
        point,
        arm(context.body)(shoulder).limit,
      ),
    };
  }

  /*
   * A handshake's base with the trunk leaned over the seat: in over the reach,
   * held through the pump, out over the return.
   * Parameter body: The body.
   * Parameter base: The standing base.
   * Parameter lean: The share of the seated joints' rooms at the clasp, and those
   * joints.
   * Parameter phases: The reach's, the shake's and the return's seconds.
   * Returns: The base, unchanged when the lean is none.
   */
  export function leaned(
    body: IAutoMovieMotionHumanBody,
    base: IAutoMovieMotionHumanActionPlan,
    lean: IRead["lean"],
    phases: ILeanedPhases,
  ): IAutoMovieMotionHumanActionPlan {
    if (lean.share === 0) return base;
    const { reach, shake, back } = phases;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const posed = prepareHumanSeatedReachPose(body, lean.joints);
    function prepareLean(read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read {
      return (time, projection, evaluation) => {
        const t: number = Math.min(reach + shake + back, Math.max(0, time));
        const ratio: number =
          t < reach
            ? share(t / reach)
            : t <= reach + shake
              ? 1
              : Math.max(0, 1 - share((t - reach - shake) / back));
        return posed(read(time, projection, evaluation), lean.share * ratio);
      };
    }
    const { preparePosture: _preparePosture, ...entered } = base;
    return {
      ...entered,
      posture: prepareLean(base.posture),
    };
  }
}

/*
 * The record of `ILeanedPhases`'s site.
 */
type ILeanedPhases = { reach: number; shake: number; back: number };

/*
 * The record of `IReadPhases`'s site.
 */
type IReadPhases = { pump: number; shake: number };

/*
 * The record of `IReadContext`'s site.
 */
type IReadContext = { partner: string };

/*
 * The record of `IReadLean`'s site.
 */
type IReadLean = {
  share: number;
  joints: IAutoMovieMotionHumanSeatedReach.IJoint[];
};

/*
 * The record of `IKindProps`'s site.
 */
type IKindProps = {
  side: AutoMovieHumanSide;
  pump: number;
  shake: number;
  arm: (
    body: IAutoMovieMotionHumanBody,
  ) => (shoulder: IAutoMovieVector3) => IAutoMovieResolveMutualGoal.ISide;
};
