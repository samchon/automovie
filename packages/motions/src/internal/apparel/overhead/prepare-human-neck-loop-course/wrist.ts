import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { prepareReferenceFrameAt } from "../../../reference-frames/prepareReferenceFrameAt";

/** Read the wrist already carrying the prop, in world space. */
export function wrist(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): ReturnType<ReturnType<typeof prepareReferenceFrameAt>> {
  return prepareReferenceFrameAt(context, {
    target: { type: "link", link: `${side}Hand` },
  })(0);
}
