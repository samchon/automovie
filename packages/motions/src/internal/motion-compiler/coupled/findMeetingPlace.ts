import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetMeeting,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/**
 * The acting performer's place in a contact that performers share: the contact
 * of the role it plays.
 *
 * @param context The performer that asks.
 * @param shared The contact, with each role's place.
 * @param axis The contact's address, for the finding.
 * @param time The second the performer needs it.
 * @returns The place, or a refusal when the performer plays none of the roles.
 */
export function findMeetingPlace(
  context: IAutoMovieMotionHumanActionContext,
  shared: Pick<IAutoMovieMotionHumanMeeting.IShared, "frames">,
  axis: string,
  time: number = 0,
): IAutoMovieResult<
  IAutoMovieMotionFrameTargetMeeting,
  IAutoMovieMotionError,
  null
> {
  const places: readonly IAutoMovieMotionFrameTargetMeeting[] = Object.values(
    shared.frames,
  );
  function played(place: IAutoMovieMotionFrameTargetMeeting): string[] {
    return place.meeting.roles.flatMap(
      ({ name, subject }: IAutoMovieMotionHumanMeeting.IShareRole): string[] =>
        name === place.role ? [subject] : [],
    );
  }
  const own: IAutoMovieMotionFrameTargetMeeting | undefined = places.find(
    (place: IAutoMovieMotionFrameTargetMeeting): boolean =>
      played(place).includes(context.subject),
  );
  return own === undefined
    ? refuseHumanMotion(
        {
          performer: context.subject,
          kind: "participant",
          axis,
          value: context.subject,
          feasible: { kind: "alternatives", values: places.flatMap(played) },
          reason: `${context.subject} takes no role of the meeting`,
          fix: "share the meeting with a role this performer plays",
        },
        context.offset + time,
      )
    : { success: true, value: own };
}
