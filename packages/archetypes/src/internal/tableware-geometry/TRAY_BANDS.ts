import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeTray } from "../../props/household/AutoMovieArchetypeTray";
import { TRAY_UNREAD_SOURCE } from "./TRAY_UNREAD_SOURCE";

/** The band of each free dimension, by kind. */
export const TRAY_BANDS: Readonly<
  Record<
    AutoMovieArchetypeTray.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeTray.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  tray: {
    mass: AutoMovieArchetypeBand.of("kg", 0.4, 1, TRAY_UNREAD_SOURCE, true),
  },
  basket: {
    mass: AutoMovieArchetypeBand.of("kg", 0.3, 0.8, TRAY_UNREAD_SOURCE, true),
  },
};
