import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeParallelBars } from "../../gym/AutoMovieArchetypeParallelBars";
import { PARALLEL_BARS_FIG_SOURCE } from "./PARALLEL_BARS_FIG_SOURCE";
import { PARALLEL_BARS_RAIL } from "./PARALLEL_BARS_RAIL";

/** The band of each free parallel bars dimension, by kind. */
export const PARALLEL_BARS_BANDS: Readonly<
  Record<
    AutoMovieArchetypeParallelBars.Kind,
    Readonly<
      Record<AutoMovieArchetypeParallelBars.Dimension, IAutoMovieArchetypeBand>
    >
  >
> = {
  dipStation: {
    height: AutoMovieArchetypeBand.metres(
      1.2,
      1.4,
      "an estimate: above the hips of a standing adult, so bent knees clear the floor; no maker's sheet was read",
      true,
    ),
    length: AutoMovieArchetypeBand.metres(
      0.5,
      0.7,
      "an estimate; no maker's sheet was read",
      true,
    ),
    spacing: AutoMovieArchetypeBand.metres(
      0.5,
      0.6,
      "an estimate: a little wider than the shoulders; no maker's sheet was read",
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.035,
      0.045,
      "an estimate; no maker's sheet was read",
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
  parallelBars: {
    height: AutoMovieArchetypeBand.metres(2.0, 2.0, PARALLEL_BARS_FIG_SOURCE),
    length: AutoMovieArchetypeBand.metres(3.5, 3.5, PARALLEL_BARS_FIG_SOURCE),
    spacing: AutoMovieArchetypeBand.metres(0.42, 0.52, PARALLEL_BARS_FIG_SOURCE),
    diameter: PARALLEL_BARS_RAIL,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      100,
      200,
      "an estimate; the norm states no mass",
      true,
    ),
  },
};
