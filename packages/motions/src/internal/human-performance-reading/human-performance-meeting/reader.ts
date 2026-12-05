import type { IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanEntryState, AutoMovieMotionHumanActionKey, IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanSegment, IAutoMovieMotionHumanSkill, IAutoMovieMotionMeetingRole, IAutoMovieMotionMeetingKind, IAutoMovieMotionMeeting } from "@automovie/interface";
import { prepareMotionMeeting } from "../../meeting-timing/prepareMotionMeeting";
import { readHumanPerformancePerson } from "../readHumanPerformancePerson";
import type { IHumanFrame } from "../IHumanFrame";
import { prepareReadHumanFrame } from "../../frame-composition/prepareReadHumanFrame";

import { skill as humanPerformanceStyleSkill } from "../human-performance-style/skill";
import type { ReaderPartner } from "./ReaderPartner";
import type { IReaderContext } from "./IReaderContext";
import type { IPartner as IPartnerType } from "./IPartner";
import { cast as humanPerformanceMeetingCast } from "./cast";
import { plays as humanPerformanceMeetingPlays } from "./plays";
import { place as humanPerformanceMeetingPlace } from "./place";
import { prepareSetsOut as humanPerformanceMeetingPrepareSetsOut } from "./prepareSetsOut";
import { prepareSeated as humanPerformanceMeetingPrepareSeated } from "./prepareSeated";

/*
 * The action context's meeting reader (`IHumanActionContext.meeting`): one
 * record per meeting, computed by the role planned first from where and when
 * every role sets out, and read by every other role while it lies ahead of its
 * own start. A partner's actions are placed before the record is computed, so
 * each role sets out when its own earlier actions end and the contact waits
 * for the later arrival (`motionMeeting`), as a handshake or a high five meets
 * when the slower hand arrives. Each role states whether a seat bears it then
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
 * Returns: The reader.
 */
export function reader(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanEntryState,
  start: number,
  family: AutoMovieMotionHumanActionKey,
): IAutoMovieMotionHumanActionContext["meeting"] {
  // Each role's skill for this family, so a kind's timing reads every
  // role's approach at its own performer's skill whichever role plans.
  function skill(
    person: IAutoMovieMotionHumanSegment.IPerson,
  ): IAutoMovieMotionHumanSkill {
    return humanPerformanceStyleSkill(
      person.performer,
      family,
      person.skill,
    );
  }
  function own(role: string): IAutoMovieMotionMeetingRole {
    return {
      name: role,
      subject,
      body,
      posture: entry.posture,
      bones: body.poseResolution.resolveMap(entry.pose),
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
    kind: IAutoMovieMotionMeetingKind,
    role: string,
    partner?: ReaderPartner,
    window?: IAutoMovieMotionMeeting.IWindow,
  ): IAutoMovieMotionMeeting => {
    const context: IReaderContext = { start };
    const others: readonly IPartnerType[] =
      partner === undefined ? [] : "subject" in partner ? [partner] : partner;
    if (others.length === 0)
      return prepareMotionMeeting(kind)([own(role)], context, window);

    // The role planned first computes the meeting; every other reads
    // that record while it still lies ahead of its own start.
    const cast: readonly string[] = humanPerformanceMeetingCast([
      subject,
      ...others.map((o: IPartnerType): string => o.subject),
    ]);
    function reused(): IAutoMovieMotionMeeting | undefined {
      const kept:
        | IAutoMovieMotionHumanPerformanceState.IMeetingRecord
        | undefined = [...self.meetings].reverse().find(
        (
          record: IAutoMovieMotionHumanPerformanceState.IMeetingRecord,
        ): boolean =>
          record.act === kind.name &&
          humanPerformanceMeetingPlays(record.cast, cast) &&
          record.window?.start === window?.start &&
          record.window?.end === window?.end,
      );
      return kept !== undefined &&
        kept.subject !== subject &&
        kept.meeting.instants.relax > start
        ? kept.meeting
        : undefined;
    }
    const early: IAutoMovieMotionMeeting | undefined = reused();
    if (early !== undefined) return early;
    // A partner placed whole plans the meeting in its own part, reading
    // this role where its placed actions end, and this role reads that
    // record.
    humanPerformanceMeetingPlace(self, others);
    const planned: IAutoMovieMotionMeeting | undefined = reused();
    if (planned !== undefined) return planned;
    const meeting: IAutoMovieMotionMeeting = prepareMotionMeeting(kind)(
      [
        own(role),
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
            const { posture, pose }: IHumanFrame =
              prepareReadHumanFrame(person)(time);
            return {
              name: other.role,
              subject: other.subject,
              body,
              posture,
              bones: body.poseResolution.resolveMap(pose),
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
    self.meetings.push({ act: kind.name, cast, window, subject, meeting });
    return meeting;
  };
}
