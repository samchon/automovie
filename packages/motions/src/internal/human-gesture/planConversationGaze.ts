import type { IAutoMovieMotionHumanGaze, IAutoMovieMotionHumanLook } from "@automovie/interface";
import { prepareHumanGlances } from "../gaze/prepareHumanGlances";

/**
 * Plan one participant's glances toward a fixed partner.
 *
 * Longer face dwell while listening follows Acarturk et al. (2021),
 * Tables 3 and 5, through {@link AutoMovieMotionHumanLook.glances}.
 *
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
  return prepareHumanGlances({
    ...plan,
    partner: (): string => partner,
  });
}
