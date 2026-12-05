import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { HANDHELD_DEVICE_DATA_PHONE } from "./HANDHELD_DEVICE_DATA_PHONE";
import { HANDHELD_DEVICE_DATA_REMOTE } from "./HANDHELD_DEVICE_DATA_REMOTE";
import { kgHandheldDeviceData } from "./kgHandheldDeviceData";

import type { HandheldDeviceKind } from "./HandheldDeviceKind";
import type { HandheldDeviceDimension } from "./HandheldDeviceDimension";

/** Device dimension bands by kind. Only phone and remote have free dimensions. */
export const HANDHELD_DEVICE_BANDS: Readonly<
  Record<HandheldDeviceKind, Readonly<Partial<Record<HandheldDeviceDimension, IAutoMovieArchetypeBand>>>>
> = {
  phone: {
    width: AutoMovieArchetypeBand.metres(
      0.0642,
      0.078,
      HANDHELD_DEVICE_DATA_PHONE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.1315,
      0.1634,
      HANDHELD_DEVICE_DATA_PHONE,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.00564,
      0.00875,
      HANDHELD_DEVICE_DATA_PHONE,
      true,
    ),
    mass: kgHandheldDeviceData(0.135, 0.249, HANDHELD_DEVICE_DATA_PHONE, true),
  },
  camera: {},
  remote: {
    width: AutoMovieArchetypeBand.metres(
      0.035,
      0.042,
      HANDHELD_DEVICE_DATA_REMOTE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.136,
      0.142,
      HANDHELD_DEVICE_DATA_REMOTE,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.00925,
      0.02,
      HANDHELD_DEVICE_DATA_REMOTE,
      true,
    ),
    mass: kgHandheldDeviceData(
      0.0434,
      0.085,
      HANDHELD_DEVICE_DATA_REMOTE,
      true,
    ),
  },
  tablet: {},
  walkieTalkie: {},
};
