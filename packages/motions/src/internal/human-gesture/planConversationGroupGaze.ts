import type { IAutoMovieMotionHumanConversation, IAutoMovieMotionHumanGaze } from "@automovie/interface";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";

/**
 * Directs a participant's gaze across a group conversation.
 *
 * Split a continuous utterance into turns when the speaker changes
 * addressee. Each turn's last gaze releases at its authored end.
 *
 * @param props The group and the speaking spans that direct the gaze.
 * @returns Glance requests on the film clock.
 * @throws {AutoMovieMotionHumanRefusal} As {@link AutoMovieMotionHumanLook.groupGlances}.
 */
export function planConversationGroupGaze(
  props: IAutoMovieMotionHumanConversation.IGroupGaze,
): IAutoMovieMotionHumanGaze.ILayer[] {
  return AutoMovieMotionHumanLook.groupGlances(props);
}
