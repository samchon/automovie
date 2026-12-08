import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypePullUpBar } from "../../gym/AutoMovieArchetypePullUpBar";
import { PULL_UP_BAR_FIG_SOURCE } from "../suspended-apparatus/PULL_UP_BAR_FIG_SOURCE";

/** The band of each pull-up bar dimension, by kind. */
export const PULL_UP_BAR_BANDS: Readonly<
  Record<
    AutoMovieArchetypePullUpBar.Kind,
    Readonly<Record<AutoMovieArchetypePullUpBar.Dimension, IAutoMovieArchetypeBand>>
  >
> = {
  gym: {
    height: AutoMovieArchetypeBand.metres(
      2.0,
      2.4,
      "an estimate: above a standing adult's reach, under a room's ceiling; no maker's sheet was read",
      true,
    ),
    length: AutoMovieArchetypeBand.metres(
      1.0,
      1.3,
      "an estimate: a power rack's width; no maker's sheet was read",
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.028,
      0.034,
      "an estimate: from a competition bar's 28 mm to a thick rack bar; no maker's sheet was read",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      15,
      40,
      "an estimate; no maker's sheet was read",
      true,
    ),
  },
  horizontalBar: {
    height: AutoMovieArchetypeBand.metres(2.8, 2.8, PULL_UP_BAR_FIG_SOURCE),
    length: AutoMovieArchetypeBand.metres(2.4, 2.4, PULL_UP_BAR_FIG_SOURCE),
    diameter: AutoMovieArchetypeBand.metres(
      0.028,
      0.028,
      PULL_UP_BAR_FIG_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      40,
      80,
      "an estimate; the norm states no mass",
      true,
    ),
  },
};
