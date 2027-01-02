import type { IAutoMovieExportError } from "@automovie/interface";

import type { IDeliveryTrack } from "./IDeliveryTrack";
import { deliveryTrackError } from "./deliveryTrackError";

/** Report a source instant that cannot occupy a distinct file key. */
export function deliveryIntervalError(
  clip: string,
  track: IDeliveryTrack,
  time: number,
): IAutoMovieExportError {
  return deliveryTrackError(
    "interval",
    JSON.stringify(["clip", clip, ...track.channel.source, track.channel.path]),
    time,
    "Two distinct encoded instants",
    "Time precision leaves the interpolation error unresolved.",
    "Change the time origin or split the clip.",
  );
}
