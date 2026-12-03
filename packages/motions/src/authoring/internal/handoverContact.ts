import type {
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Require the local grip key to use the meeting's contact second. */
export function handoverContact<Instant extends string>(
  phases: IAutoMovieMotionHumanPhases<Instant>,
  contact: Instant,
  meeting: IAutoMovieMotionHumanMeeting.IShared,
): number {
  const time: number = phases.time(contact);
  if (
    time >= 0 &&
    time < phases.end &&
    Math.abs(time - meeting.time) <= 1e-9
  )
    return time;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "phases",
    value: time,
    reason: `contact at ${time} s must match the shared meeting at ${meeting.time} s within the action`,
    fix: "place the contact phase at the meeting's second and leave time after it",
  });
}
