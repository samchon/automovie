import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingRole,
} from "@automovie/interface";

import { findHumanPerson } from "../../action-placement";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareBoneChannels } from "../../evaluator/prepareBoneChannels";
import { prepareReadHumanFrame } from "../../frame-composition/prepareReadHumanFrame";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import type { IHumanMeetingDemand } from "../../meeting-contacts/IHumanMeetingDemand";
import { prepareMotionMeeting } from "../../meeting-timing/prepareMotionMeeting";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IHumanFrame } from "../IHumanFrame";
import { skill as humanPerformanceStyleSkill } from "../human-performance-style/skill";
import { readHumanPerformancePerson } from "../readHumanPerformancePerson";
import { HumanMeetingIndex } from "./HumanMeetingIndex";
import type { IPartner as IPartnerType } from "./IPartner";
import type { IReaderContext } from "./IReaderContext";
import type { ReaderPartner } from "./ReaderPartner";
import { cast as humanPerformanceMeetingCast } from "./cast";
import { place as humanPerformanceMeetingPlace } from "./place";
import { prepareSeated as humanPerformanceMeetingPrepareSeated } from "./prepareSeated";
import { prepareSetsOut as humanPerformanceMeetingPrepareSetsOut } from "./prepareSetsOut";

/*
 * The action context's meeting reader (`IHumanActionContext.meeting`): one
 * record per meeting, computed by the role planned first from where and when
 * every role sets out, and read by every other role while it lies ahead of its
 * own start. A partner's earlier actions, those that reach this action's
 * start, are placed before the record is computed, so each role sets out when
 * its own earlier actions end and the contact waits for the later arrival
 * (`motionMeeting`), as a handshake or a high five meets when the slower hand
 * arrives. Each role states whether a seat bears it then
 * (`motionMeeting.IRole.seated`): this role from its entry's supports,
 * a partner from the seat window its placed action holds open at that second.
 */

/**
 * The meeting reader of one placed action.
 * Parameter self: The performance's state.
 * Parameter subject: The action's performer.
 * Parameter body: The performer's body.
 * Parameter entry: The state the action is entered from.
 * Parameter start: The film second of the action's time zero.
 * Parameter family: The action's family, whose skill each role reads.
 * Parameter meetings: The performance's meeting records, indexed.
 * Parameter anchor: The action whose events another role can align to.
 * Returns: The reader.
 */
export function reader(
  self: IHumanPerformanceState,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanEntryState,
  start: number,
  family: AutoMovieMotionHumanActionKey,
  meetings: HumanMeetingIndex,
  anchor?: string,
): IAutoMovieMotionHumanActionContext["meeting"] {
  // Each occurrence keeps the exact agreements its roles consumed. Later
  // occurrences of the same cast can advance the performance's index without
  // changing an earlier action when it is settled.
  let agreed: HumanMeetingIndex | undefined;
  // Each role's skill for this family, so a kind's timing reads every
  // role's approach at its own performer's skill whichever role plans.
  function skill(
    person: IAutoMovieMotionHumanSegment.IPerson,
  ): IAutoMovieMotionHumanSkill {
    return humanPerformanceStyleSkill(person.performer, family, person.skill);
  }
  function requested(
    kind: IHumanMeetingDemand,
    actor: IAutoMovieMotionHumanBody,
    role: string,
  ): readonly AutoMovieHumanoidBone[] | undefined {
    return kind.tabletop !== undefined || kind.couple !== undefined
      ? undefined
      : kind.entryBones?.(actor, role);
  }
  function own(
    kind: IHumanMeetingDemand,
    role: string,
  ): IAutoMovieMotionMeetingRole {
    return {
      name: role,
      subject,
      body,
      posture: entry.posture,
      bones: preparePoseBones(body, requested(kind, body, role))(entry.pose),
      seated: entry.supports.some(
        (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          s.kind === "seat",
      ),
      entry: { posture: entry.posture, pose: entry.pose },
      skill: skill(readHumanPerformancePerson(self, subject)),
      start,
    };
  }
  return (
    kind: IHumanMeetingDemand,
    role: string,
    partner?: ReaderPartner,
    window?: IAutoMovieMotionMeeting.IWindow,
  ): IAutoMovieMotionMeeting.IResult => {
    const context: IReaderContext = { start };
    const others: readonly IPartnerType[] =
      partner === undefined ? [] : "subject" in partner ? [partner] : partner;
    if (others.length === 0)
      return prepareMotionMeeting(kind)([own(kind, role)], context, window);

    // The role planned first computes the meeting; every other reads
    // that record while it still lies ahead of its own start.
    const cast: readonly string[] = humanPerformanceMeetingCast([
      subject,
      ...others.map((o: IPartnerType): string => o.subject),
    ]);
    const ownAgreement: IAutoMovieMotionMeeting | undefined =
      agreed?.last(kind.name, cast, window)?.meeting;
    if (ownAgreement !== undefined)
      return { success: true, value: ownAgreement };
    function remember(
      meeting: IAutoMovieMotionMeeting,
    ): IAutoMovieMotionMeeting {
      (agreed ??= new HumanMeetingIndex()).push({
        act: kind.name,
        cast,
        window,
        subject,
        meeting,
      });
      return meeting;
    }
    function reused(): IAutoMovieMotionMeeting | undefined {
      const kept:
        | IAutoMovieMotionHumanPerformanceState.IMeetingRecord
        | undefined = meetings.last(kind.name, cast, window);
      return kept !== undefined &&
        kept.subject !== subject &&
        kept.meeting.instants.relax > start
        ? remember(kept.meeting)
        : undefined;
    }
    const early: IAutoMovieMotionMeeting | undefined = reused();
    if (early !== undefined) return { success: true, value: early };
    const errors: IAutoMovieMotionError[] = others
      .filter(({ subject }) => findHumanPerson(self, subject) === undefined)
      .map(({ subject }) => toHumanMotionError({
        kind: "participant",
        axis: "performer",
        value: subject,
        feasible: { kind: "alternatives", values: self.people.map((
          { performer },
        ) => performer.subject) },
        reason: `the performance has no performer named ${subject}`,
        fix: `name one of the performance's performers, or add ${subject} to them`,
      }, start));
    if (errors.length > 0) return { success: false, value: null, errors };
    // A partner whose part starts before this action plans the meeting in
    // that part, reading this role where its placed actions end, and this
    // role reads that record; otherwise this role computes it.
    const placed: ReturnType<typeof humanPerformanceMeetingPlace> =
      humanPerformanceMeetingPlace(self, others, start);
    if (!placed.success) return placed;
    const planned: IAutoMovieMotionMeeting | undefined = reused();
    if (planned !== undefined) return { ...placed, value: planned };
    const meeting: IAutoMovieMotionMeeting.IResult = prepareMotionMeeting(kind)(
      [
        own(kind, role),
        ...others.map(
          (
            other: IAutoMovieMotionHumanActionContext.IPartner,
          ): IAutoMovieMotionMeetingRole => {
            const time: number = humanPerformanceMeetingPrepareSetsOut(
              self,
              other.subject,
            )(start);
            const person: IAutoMovieMotionHumanSegment.IPerson =
              readHumanPerformancePerson(self, other.subject);
            const body: IAutoMovieMotionHumanBody = person.performer.body;
            // Both entry forms and their bones describe one displayed frame.
            const demand: readonly AutoMovieHumanoidBone[] | undefined =
              requested(kind, body, other.role);
            const { posture, pose }: IHumanFrame =
              prepareReadHumanFrame(person)(time, prepareBoneChannels(body, demand));
            return {
              name: other.role,
              subject: other.subject,
              body,
              posture,
              bones: preparePoseBones(body, demand)(pose),
              start: time,
              seated: humanPerformanceMeetingPrepareSeated(person.segments)(time),
              entry: { posture, pose },
              skill: skill(person),
            };
          },
        ),
      ],
      context,
      window,
    );
    if (meeting.success)
      meetings.push({ act: kind.name, cast, window, subject, meeting: remember(meeting.value), anchor });
    return withContactWarnings(meeting, placed);
  };
}
