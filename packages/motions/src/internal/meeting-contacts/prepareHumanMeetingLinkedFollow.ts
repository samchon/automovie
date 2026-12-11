import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { prepareStepFollowWindow } from "../secondary-follow/prepareStepFollowWindow";
import type { IHumanMeetingLinkedFollow } from "./IHumanMeetingLinkedFollow";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Prepare the follower on a complete leader walk before fitting its hands. */
export function prepareHumanMeetingLinkedFollow<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.ILink<Instant>,
  start: number,
  end: number,
): IHumanMeetingLinkedFollow {
  if (props.anchor === undefined)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "role",
      value: props.role,
      feasible: { kind: "alternatives", values: ["lead"] },
      reason: "linked following needs an anchor with the leader's timed footfalls",
      fix: "supply the leader's placed walk or use lead for an independent travel base",
    });
  const response: IAutoMovieMotionHumanVariation.IReacted | undefined = props.delay === undefined
    ? AutoMovieMotionHumanVariation.reaction(context, {
        sense: "touch",
        stimulus: `meeting.link.${props.partner}.${props.anchor}`,
      })
    : undefined;
  const delay: number = HumanMotionBound.within(
    "delay",
    props.delay ?? response!.delay,
    0,
    Infinity,
    "s",
  );
  const part: IAutoMovieMotionHumanPreparedPart = prepareStepFollowWindow(
    context,
    {
      partner: props.partner,
      anchor: props.anchor,
      start,
      delay,
      holdEnd: end,
      actionEnd: props.phases.end,
    },
  );
  return {
    part: {
      ...part,
      tracks: part.tracks.map(
        (track: IAutoMovieMotionHumanPreparedTrack): IAutoMovieMotionHumanPreparedTrack =>
          ({ ...track, end: Infinity }),
      ),
      variations: [...part.variations, ...(response?.uses ?? [])],
    },
    delay,
  };
}
