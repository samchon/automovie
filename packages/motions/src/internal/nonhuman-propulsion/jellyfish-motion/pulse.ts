import { AutoMovieCoreMotionJet } from "@automovie/core";

import type { AutoMovieMotionJellyfish } from "../../../primitives/entity/aquatic/AutoMovieMotionJellyfish";

/**
 * Prepare straight-course bell pulses at settled inlet speed.
 *
 * @see {@link AutoMovieMotionJellyfish.pulse} for the timing and closure.
 * @see {@link https://doi.org/10.1017/jfm.2013.434 | Alben, Miller and Peng, jet-propelled swimming}
 */
export function pulse(
  props: AutoMovieMotionJellyfish.IPulse,
): ReturnType<typeof AutoMovieCoreMotionJet.prepare> {
  return AutoMovieCoreMotionJet.prepare(props);
}
