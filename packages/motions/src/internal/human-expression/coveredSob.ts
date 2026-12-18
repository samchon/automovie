import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { COVERED_SOB } from "./COVERED_SOB";

/** Cover the cheek with the right palm and sob. */
export function coveredSob(
  context: IAutoMovieMotionHumanActionContext,
): ReturnType<typeof COVERED_SOB> {
  return COVERED_SOB(context, {
    operands: [
      AutoMovieMotionHumanReach.face({
        side: "right",
        region: "cheekRight",
        contact: "cover",
        start: "cover",
        end: "release",
      }),
    ],
  });
}
