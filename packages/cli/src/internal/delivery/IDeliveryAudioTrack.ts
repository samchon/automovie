import type { IAutoMovieInspectionError, IAutoMovieResult } from "@automovie/interface";

import type { IDeliveryAudioTiming } from "./IDeliveryAudioTiming";

/**
 * The presented span of one MP4 audio track in its own media clock, or why the
 * container does not establish it.
 */
export type IDeliveryAudioTrack = IAutoMovieResult<
  IDeliveryAudioTiming | null,
  IAutoMovieInspectionError<"delivery-decode">
>;
