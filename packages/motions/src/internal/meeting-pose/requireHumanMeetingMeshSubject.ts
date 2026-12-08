import type {
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingRole,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Require the performer placed in this mesh role. */
export function requireHumanMeetingMeshSubject(
  meeting: IAutoMovieMotionMeeting,
  role: string,
  i: number,
): string {
  const present:
    | Pick<IAutoMovieMotionMeetingRole, "name" | "subject">
    | undefined = meeting.roles.find(
    (r: Pick<IAutoMovieMotionMeetingRole, "name" | "subject">): boolean =>
      r.name === role,
  );
  if (present === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: `roles[${i}]`,
      value: role,
      feasible: {
        kind: "alternatives",
        values: meeting.roles.map(
          (r: Pick<IAutoMovieMotionMeetingRole, "name" | "subject">): string =>
            r.name,
        ),
      },
      reason: `the meeting "${meeting.kind}" has no performer in the role "${role}"`,
      fix: "place a performer in every role the key pose adapts",
    });
  return present.subject;
}
