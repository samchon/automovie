import type { IAutoMovieCamera } from "@automovie/interface";

import type { ChannelFields } from "./ChannelFields";
import { ABOVE_ZERO, FRAME, ID, POSITION, ROTATION, held, number } from "./channelRows";

/** What of a camera changes while it plays. */
export const CAMERA_CHANNELS: ChannelFields<IAutoMovieCamera> = {
  id: ID,
  transform: FRAME,
  position: POSITION,
  rotation: ROTATION,
  fovY: number("degrees", { min: 0, max: 180, inclusiveMin: false }),
  near: number("m", ABOVE_ZERO),
  far: number("m", ABOVE_ZERO),
  depthPrecision: held("a demand on the depth buffer, which is made before it plays"),
};
