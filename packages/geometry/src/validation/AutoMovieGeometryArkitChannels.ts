import type { AutoMovieArkitChannel } from "@automovie/interface";

import { ARKIT_CHANNELS } from "../internal/shape-validation/ARKIT_CHANNELS";

/**
 * The 52 ARKit blendshape channels an expression may name and the viewer writes
 * to morph targets.
 */
export const AutoMovieGeometryArkitChannels: ReadonlySet<AutoMovieArkitChannel> =
  ARKIT_CHANNELS;
