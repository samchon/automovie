import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";
import * as HandheldDeviceData from "../HandheldDeviceData";

import type { Kind } from "./Kind";
import type { Dimension } from "./Dimension";

/** Device dimension bands by kind. Only phone and remote have free dimensions. */
export const BANDS: Readonly<
  Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
> = {
  phone: {
    width: AutoMovieArchetypeBand.metres(
      0.0642,
      0.078,
      HandheldDeviceData.PHONE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.1315,
      0.1634,
      HandheldDeviceData.PHONE,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.00564,
      0.00875,
      HandheldDeviceData.PHONE,
      true,
    ),
    mass: HandheldDeviceData.kg(0.135, 0.249, HandheldDeviceData.PHONE, true),
  },
  camera: {},
  remote: {
    width: AutoMovieArchetypeBand.metres(
      0.035,
      0.042,
      HandheldDeviceData.REMOTE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.136,
      0.142,
      HandheldDeviceData.REMOTE,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.00925,
      0.02,
      HandheldDeviceData.REMOTE,
      true,
    ),
    mass: HandheldDeviceData.kg(
      0.0434,
      0.085,
      HandheldDeviceData.REMOTE,
      true,
    ),
  },
  tablet: {},
  walkieTalkie: {},
};
