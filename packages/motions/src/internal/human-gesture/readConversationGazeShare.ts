import type { IAutoMovieMotionHumanLook } from "@automovie/interface";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";

/**
 * Measures the fraction of a film window spent looking at people.
 *
 * Give the gaze layers in time order and a finite window. Each layer holds
 * until its release or the next layer's start, whichever comes first. At a
 * shared start the last layer takes effect. Time spent looking away or
 * without an active layer counts toward the window's length.
 *
 * @param props The gaze layers and the window in film seconds.
 * @returns The authored person-target time divided by the window's length,
 *   in [0, 1].
 * @throws {AutoMovieMotionHumanRefusal} `parameter` on a nonfinite `start`,
 *   or an `end` outside the finite seconds after `start`.
 */
export function readConversationGazeShare(props: IAutoMovieMotionHumanLook.IShare): number {
  return AutoMovieMotionHumanLook.share(props);
}
