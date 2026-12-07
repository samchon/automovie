import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeTray } from "../../props/AutoMovieArchetypeTray";
import { TRAY_UNREAD_SOURCE } from "./TRAY_UNREAD_SOURCE";

/** The band of each free dimension, by kind. */
export const TRAY_BANDS: Readonly<
  Record<
    AutoMovieArchetypeTray.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeTray.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  tray: {
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.4,
      1,
      TRAY_UNREAD_SOURCE,
      true,
    ),
  },
  basket: {
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.3,
      0.8,
      TRAY_UNREAD_SOURCE,
      true,
    ),
  },
};
