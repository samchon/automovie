import type { IAutoMovieCamera } from "@automovie/interface";

import { CHANNEL_BOUNDS } from "./CHANNEL_BOUNDS";
import { CHANNEL_VALUES } from "./CHANNEL_VALUES";
import type { ChannelFields } from "./ChannelFields";
import { heldChannel } from "./heldChannel";
import { numberChannel } from "./numberChannel";

/** What of a camera changes while it plays. */
export const CAMERA_CHANNELS: ChannelFields<IAutoMovieCamera> = {
  id: CHANNEL_VALUES.id,
  transform: CHANNEL_VALUES.frame,
  position: CHANNEL_VALUES.position,
  rotation: CHANNEL_VALUES.rotation,
  fovY: numberChannel("degrees", { min: 0, max: 180, inclusiveMin: false }),
  projection: heldChannel("a projection, which holds for the shot"),
  near: numberChannel("m", CHANNEL_BOUNDS.aboveZero),
  far: numberChannel("m", CHANNEL_BOUNDS.aboveZero),
  depthPrecision: heldChannel(
    "a demand on the depth buffer, which is made before it plays",
  ),
};
