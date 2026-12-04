import type { IAutoMovieMotionHumanGaze, IAutoMovieMotionHumanLook } from "@automovie/interface";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";

/**
 * Plans one participant's glances toward a fixed conversation partner.
 *
 * Each speaking or listening turn opens on the partner's face. The seeded
 * looks then alternate between the face and points in the performer's frame.
 * Listening dwells on the face longer, following Acarturk et al. (2021,
 * Tables 3 and 5) through {@link AutoMovieMotionHumanLook.glances}.
 * A turn anchor gives its durations and aversions a replayable stream.
 * The final glance of each turn holds until another gaze cue supersedes it.
 *
 * @param props The participant, their partner's subject id, the turns in
 *   film-second order, the random stream and eye height in metres.
 * @returns Gaze layer requests in time order for the performance's gaze.
 * @throws {AutoMovieMotionHumanRefusal} `parameter` on `turns.start` below
 *   zero, `turns.end` outside the finite seconds after the turn's start, or
 *   `turns.anchor` for an empty or repeated anchor. Give each turn a positive
 *   span on the film clock and each anchored turn a distinct id.
 * @see https://doi.org/10.16910/jemr.14.1.1
 */
export function planConversationGaze(
  props: Omit<IAutoMovieMotionHumanLook.IGlances, "partner" | "release"> & {
    partner: string;
  },
): IAutoMovieMotionHumanGaze.ILayer[] {
  const { partner, ...plan } = props;
  return AutoMovieMotionHumanLook.glances({
    ...plan,
    partner: (): string => partner,
  });
}
