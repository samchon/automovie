import type { AutoMovieChannelValueType } from "@automovie/interface";

import { CHANNEL_VALUE_TYPES } from "../internal/model-validation/CHANNEL_VALUE_TYPES";

/** The pointer value types a channel may declare. */
export const AutoMovieEngineChannelValueTypes: Set<AutoMovieChannelValueType> =
  CHANNEL_VALUE_TYPES;
