import { AutoMovieGeometrySceneGraphOperations } from "@automovie/geometry";
import {
  IAutoMovieChannelLimit,
  type IAutoMovieClampOutcome,
} from "@automovie/interface";

import { applyKeyedChannelLimit } from "../../animation-channels/applyKeyedChannelLimit";

const channelKey = AutoMovieGeometrySceneGraphOperations.channelKey;

/**
 * Clamp a sampled channel component by component and report each violated
 * bound.
 *
 * A null bound or omitted trailing bound leaves its side free. A missing
 * slot, a bound beyond the value width, or a minimum above its maximum
 * throws. The result is a fresh values array with violations in component
 * order.
 */
export function applyChannelLimit(
  value: number[],
  limit: IAutoMovieChannelLimit,
): IAutoMovieClampOutcome {
  return applyKeyedChannelLimit(value, limit, channelKey(limit.channel));
}
