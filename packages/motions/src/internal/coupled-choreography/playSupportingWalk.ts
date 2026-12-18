import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
} from "@automovie/interface";

import { AutoMovieMotionHumanMeeting } from "../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { performSupportWalk } from "./performSupportWalk";
import { supportWalkHolds } from "./supportWalkHolds";

/** Hold a helped person by the wrist and round the waist, and walk beside them. */
export function playSupportingWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportingWalk>,
): ReturnType<typeof performSupportWalk> {
  const { of, beside, side, duration }: IAutoMovieMotionHumanCoupled.ISupportingWalk =
    context.params;
  const left: boolean = side === "left";
  return performSupportWalk(
    context,
    left ? "helper" : "second",
    {
      helped: of,
      helper: left ? context.subject : beside,
      second: left ? beside : context.subject,
    },
    duration,
    [
      AutoMovieMotionHumanMeeting.link({
        partner: of,
        holds: supportWalkHolds(side),
        role: "lead",
        start: "walk",
      }),
    ],
  );
}
