import type {
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
} from "@automovie/interface";

import { motionMeetingMet } from "./motionMeetingMet";

/**
 * The meeting of a mutual action.
 *
 * @param kind The kind.
 * @returns The meeting at the roles present, in any order, each from the second
 * it sets out (`start`), the film second a role without its own start sets out
 * at, and the film seconds it holds over, its natural instants when absent.
 * @throws {AutoMovieMotionHumanRefusal} A `participant` refusal on `roles` with the kind's
 * range of roles, with no role or more roles than the kind has; on `role`
 * listing the kind's roles, for a role it does not name; and a `parameter`
 * refusal on `window` when the window ends before the contact can be made.
 */
export function prepareMotionMeeting(
  kind: IAutoMovieMotionMeetingKind,
): (
  roles: readonly IAutoMovieMotionMeetingRole[],
  context: IAutoMovieMotionMeeting.IOfContext,
  window?: IAutoMovieMotionMeeting.IWindow,
) => IAutoMovieMotionMeeting {
  return (
    roles: readonly IAutoMovieMotionMeetingRole[],
    context: IAutoMovieMotionMeeting.IOfContext,
    window?: IAutoMovieMotionMeeting.IWindow,
  ): IAutoMovieMotionMeeting => motionMeetingMet(kind, roles, context, window);
}
