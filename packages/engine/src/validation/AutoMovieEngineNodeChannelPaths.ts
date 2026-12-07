import type { IAutoMovieNodeChannel } from "@automovie/interface";

import { NODE_CHANNEL_PATHS } from "../internal/model-validation/NODE_CHANNEL_PATHS";

/**
 * The node properties a channel may address. `channelKey` refuses anything else
 * (it can build no key for it) and the artifact gate refuses it too, so a clip
 * cannot be committed naming a property the pipeline has no writer for.
 */
export const AutoMovieEngineNodeChannelPaths: Set<IAutoMovieNodeChannel["path"]> =
  NODE_CHANNEL_PATHS;
