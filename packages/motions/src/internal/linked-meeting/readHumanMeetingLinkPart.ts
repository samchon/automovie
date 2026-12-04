import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanMeetingLink,
} from "../../authoring/internal/prepareHumanMeetingLink";

/** Admit a prepared link or fit the requested partner hold. */
export function readHumanMeetingLinkPart<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props:
    | IAutoMovieMotionHumanMeeting.ILink<Instant>
    | IAutoMovieMotionHumanMeeting.ILinkPairPart,
): IAutoMovieMotionHumanPreparedPart {
  if ("pair" in props) {
    const { leader, follower } = props.pair;
    const role: IAutoMovieMotionHumanMeeting.IPreparedLinkRole =
      context.subject === leader.subject ? leader : follower;
    if (
      role.subject !== context.subject ||
      role.body !== context.body ||
      role.offset !== context.offset
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "pair",
        value: context.subject,
        reason: "the link was prepared for two specific bodies on their action clocks",
        fix: "prepare the link pair with these two action entries",
      });
    return role.part;
  }
  return prepareHumanMeetingLink(context, props);
}
