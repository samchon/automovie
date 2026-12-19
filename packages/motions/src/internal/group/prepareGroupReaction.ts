import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGroup,
} from "@automovie/interface";

import { AutoMovieMotionHumanGesture } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGesture";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { declareHumanTargetFrame } from "../reference-frames/declareHumanTargetFrame";
import { GROUP_REACTION } from "./GROUP_REACTION";
import { GROUP_REACTION_GESTURES } from "./GROUP_REACTION_GESTURES";

/**
 * React to a cue a little after it, in a size of one's own, while watching its
 * focus.
 */
export function prepareGroupReaction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGroup.IReaction>,
): ReturnType<typeof GROUP_REACTION> {
  const { reaction, target }: IAutoMovieMotionHumanGroup.IReaction =
    context.params;
  const { clock, operations }: IAutoMovieMotionHumanGesture.IStroke =
    AutoMovieMotionHumanGesture.prepareStroke({
      ...GROUP_REACTION_GESTURES[reaction],
      hand: AutoMovieMotionHumanDominance.hand(context),
      manner: { variation: 1 },
    });
  return GROUP_REACTION(context, {
    timing: {
      ...clock,
      phases: [
        {
          // Each member answers the cue they watch after a simple reaction
          // time of their own, which staggers one group.
          name: "waiting",
          length: { type: "latency", sense: "seen", stimulus: "cue" },
          fixed: true,
          event: false,
        },
        ...clock.phases,
      ],
      names: { prepare: "reaction", end: "reactionSettled" },
    },
    groups: [
      [
        ...operations,
        {
          type: "lookAt",
          props: {
            start: "start",
            end: "end",
            target: declareHumanTargetFrame(target),
            recruit: reaction === "deject" ? "head" : "auto",
            track: "live",
            fall: 0,
          },
        },
      ],
    ],
  });
}
