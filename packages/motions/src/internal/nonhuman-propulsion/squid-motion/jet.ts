import { AutoMovieEngineMotionJet } from "@automovie/engine";

import type { AutoMovieMotionSquid } from "../../../entity/AutoMovieMotionSquid";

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
): ReturnType<typeof AutoMovieEngineMotionJet.prepare> {
  return AutoMovieEngineMotionJet.prepare(props, props.reverseAt);
}
