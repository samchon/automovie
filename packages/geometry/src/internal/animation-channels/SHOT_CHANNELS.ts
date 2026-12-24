import type { IAutoMovieShotExposure, IAutoMovieShotLens } from "@automovie/interface";

import type { ChannelFields } from "./ChannelFields";
import type { IChannelField } from "./IChannelField";
import { ABOVE_ZERO, ANY, held, number } from "./channelRows";

const LENS: ChannelFields<IAutoMovieShotLens> = {
  location: held("a place in the source"),
  focalLength: number("mm", ABOVE_ZERO),
  sensorWidth: number("mm", ABOVE_ZERO),
  sensorHeight: number("mm", ABOVE_ZERO),
  shiftX: number("mm", ANY),
  shiftY: number("mm", ANY),
  near: number("m", ABOVE_ZERO),
  far: number("m", ABOVE_ZERO),
};
const EXPOSURE: ChannelFields<IAutoMovieShotExposure> = {
  location: held("a place in the source"),
  aperture: number("", ABOVE_ZERO),
  shutter: number("s", ABOVE_ZERO),
  iso: number("", ABOVE_ZERO),
  circleOfConfusion: number("mm", ABOVE_ZERO),
};

/** The camera of a shot as an animation addresses it, such as `/lens/focalLength`. */
export const SHOT_CHANNELS: IChannelField.IRecord = {
  type: "record",
  fields: {
    lens: { type: "record", fields: LENS },
    exposure: { type: "record", fields: EXPOSURE },
  },
};
