import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";
import { TREE_CROWN } from "./TREE_CROWN";
import { TREE_FIR_MOISTURE } from "./TREE_FIR_MOISTURE";
import { TREE_LIVE_CROWN } from "./TREE_LIVE_CROWN";
import { TREE_MOISTURE } from "./TREE_MOISTURE";
import { TREE_SILVICS } from "./TREE_SILVICS";
import { TREE_WIND_RIVER } from "./TREE_WIND_RIVER";

/** The band of each free dimension, by kind. */
export const TREE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeTree.Kind,
    Readonly<Record<AutoMovieArchetypeTree.TreeDimension, IAutoMovieArchetypeBand>>
  >
> = {
  whiteOak: {
    height: AutoMovieArchetypeBand.metres(24, 30, TREE_SILVICS),
    dbh: AutoMovieArchetypeBand.metres(0.91, 1.22, TREE_SILVICS),
    crownBase: AutoMovieArchetypeBand.of("", 0.5, 0.6, TREE_CROWN, true),
    moisture: AutoMovieArchetypeBand.of("", 0.64, 0.78, TREE_MOISTURE),
  },
  douglasFir: {
    height: AutoMovieArchetypeBand.metres(50.8, 61.6, TREE_WIND_RIVER),
    dbh: AutoMovieArchetypeBand.metres(0.871, 1.535, TREE_WIND_RIVER),
    crownBase: AutoMovieArchetypeBand.of(
      "",
      1 - 0.64,
      1 - 0.45,
      TREE_LIVE_CROWN,
    ),
    moisture: AutoMovieArchetypeBand.of("", 0.37, 1.15, TREE_FIR_MOISTURE),
  },
};
