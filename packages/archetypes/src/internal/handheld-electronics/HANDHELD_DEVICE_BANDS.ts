import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { HANDHELD_DEVICE_PHONE_SOURCE } from "./HANDHELD_DEVICE_PHONE_SOURCE";
import { HANDHELD_DEVICE_REMOTE_SOURCE } from "./HANDHELD_DEVICE_REMOTE_SOURCE";
import type { HandheldDeviceDimension } from "./HandheldDeviceDimension";
import type { HandheldDeviceKind } from "./HandheldDeviceKind";

/** Device dimension bands by kind. Only phone and remote have free dimensions. */
export const HANDHELD_DEVICE_BANDS: Readonly<
  Record<HandheldDeviceKind, Readonly<Partial<Record<HandheldDeviceDimension, IAutoMovieArchetypeBand>>>>
> = {
  phone: {
    width: AutoMovieArchetypeBand.metres(
      0.0642,
      0.078,
      HANDHELD_DEVICE_PHONE_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.1315,
      0.1634,
      HANDHELD_DEVICE_PHONE_SOURCE,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.00564,
      0.00875,
      HANDHELD_DEVICE_PHONE_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.135,
      0.249,
      HANDHELD_DEVICE_PHONE_SOURCE,
      true,
    ),
  },
  camera: {},
  remote: {
    width: AutoMovieArchetypeBand.metres(
      0.035,
      0.042,
      HANDHELD_DEVICE_REMOTE_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.136,
      0.142,
      HANDHELD_DEVICE_REMOTE_SOURCE,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.00925,
      0.02,
      HANDHELD_DEVICE_REMOTE_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.0434,
      0.085,
      HANDHELD_DEVICE_REMOTE_SOURCE,
      true,
    ),
  },
  tablet: {},
  walkieTalkie: {},
};
