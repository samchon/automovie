import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBench } from "../../gym/AutoMovieArchetypeBench";
import { BENCH_IPF } from "./BENCH_IPF";

/** The band of each free dimension, by kind. */
export const BENCH_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBench.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBench.Dimension, IAutoMovieArchetypeBand>>
    >
  >
> = {
  flat: {
    length: AutoMovieArchetypeBand.metres(
      1.22,
      1.3,
      `${BENCH_IPF}; the upper end is an estimate`,
      true,
    ),
    width: AutoMovieArchetypeBand.metres(0.29, 0.32, BENCH_IPF),
    height: AutoMovieArchetypeBand.metres(0.42, 0.45, BENCH_IPF),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      20,
      40,
      "an estimate; no maker's sheet was read",
      true,
    ),
  },
};
