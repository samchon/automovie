import type {
  IAutoMovieShotExposure,
  IAutoMovieShotLens,
} from "@automovie/interface";

import { CHANNEL_BOUNDS } from "./CHANNEL_BOUNDS";
import type { ChannelFields } from "./ChannelFields";
import type { IChannelField } from "./IChannelField";
import { heldChannel } from "./heldChannel";
import { numberChannel } from "./numberChannel";

const LENS: ChannelFields<IAutoMovieShotLens> = {
  location: heldChannel("a place in the source"),
  focalLength: numberChannel("mm", CHANNEL_BOUNDS.aboveZero),
  sensorWidth: numberChannel("mm", CHANNEL_BOUNDS.aboveZero),
  sensorHeight: numberChannel("mm", CHANNEL_BOUNDS.aboveZero),
  shiftX: numberChannel("mm", CHANNEL_BOUNDS.any),
  shiftY: numberChannel("mm", CHANNEL_BOUNDS.any),
  near: numberChannel("m", CHANNEL_BOUNDS.aboveZero),
  far: numberChannel("m", CHANNEL_BOUNDS.aboveZero),
};
const EXPOSURE: ChannelFields<IAutoMovieShotExposure> = {
  location: heldChannel("a place in the source"),
  aperture: numberChannel("", CHANNEL_BOUNDS.aboveZero),
  shutter: numberChannel("s", CHANNEL_BOUNDS.aboveZero),
  iso: numberChannel("", CHANNEL_BOUNDS.aboveZero),
  circleOfConfusion: numberChannel("mm", CHANNEL_BOUNDS.aboveZero),
};

/** The camera of a shot as an animation addresses it, such as `/lens/focalLength`. */
export const SHOT_CHANNELS: IChannelField.IRecord = {
  type: "record",
  fields: {
    lens: { type: "record", fields: LENS },
    exposure: { type: "record", fields: EXPOSURE },
  },
};
