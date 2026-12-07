import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";

/** Read a material sole or ball point on the displayed entry foot. */
export function entryFootPoint(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  point: "ball" | "sole",
): IAutoMovieVector3 {
  return AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", site: `${point}${side === "left" ? "Left" : "Right"}` },
  })(0).position;
}
