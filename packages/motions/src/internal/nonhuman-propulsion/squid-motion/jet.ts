import { AutoMovieCoreMotionJet } from "@automovie/core";

import type { AutoMovieMotionSquid } from "../../../primitives/entity/aquatic/AutoMovieMotionSquid";

/**
 * Prepare mantle pulses with a fixed attitude across reversal.
 *
 * @mechanics delegated
 * @see {@link AutoMovieMotionSquid.jet} for reversal and cue timing.
 * @see {@link https://doi.org/10.1093/icb/icad086 | York et al., mantle contraction and jet direction}
 * @see {@link https://doi.org/10.1093/icb/icn043 | Bartol et al., arms-first and tail-first jetting}
 */
export function jet(
  props: AutoMovieMotionSquid.IJet,
): ReturnType<typeof AutoMovieCoreMotionJet.prepare> {
  return AutoMovieCoreMotionJet.prepare(props, props.reverseAt);
}
