import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type { HumanFrameDelay } from "../../internal/reference-frames/HumanFrameDelay";
import type { HumanPostureAt } from "../../internal/reference-frames/HumanPostureAt";
import type { IHumanFrameReader } from "./IHumanFrameReader";
import { prepareHumanFrameReader as prepareFrame } from "../../internal/reference-frames/prepareHumanFrameReader";

/*
 * A frame target prepared for a context: the places it names solved once and a
 * link's point taken once in the link's own frame, so a second only composes
 * what its readers give.
 *
 * Parameter context: The occurrence's context.
 * Parameter target: The frame target.
 * Parameter delay: Seconds another performer is read before the second.
 * Returns: The frame on the acting performer's posture so far (`before`), else
 * the carrier's under an overlay, else the entry's: its reader, on the
 * action's seconds.
 */
export function prepareHumanFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  delay?: HumanFrameDelay,
): (before?: HumanPostureAt) => IHumanFrameReader {
  return prepareFrame(context, target, delay);
}
