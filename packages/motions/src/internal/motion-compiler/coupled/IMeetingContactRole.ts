import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionMeetingRole,
} from "@automovie/interface";

/** A role of a contact where it stands, with the hand it uses. */
export interface IMeetingContactRole {
  readonly role: IAutoMovieMotionMeetingRole;
  readonly side: AutoMovieHumanSide;
  readonly contact: IAutoMovieMotionHumanMeeting.IKindContact;
}
