import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { TREE_BRANCHES } from "./TREE_BRANCHES";
import { TREE_MAX_BRANCHES } from "./TREE_MAX_BRANCHES";

/** How many lower branches a tree may have. */
export const TREE_COUNT_BANDS: Readonly<
  Record<"branches", IAutoMovieModelBand>
> = {
  branches: {
    ...AutoMovieArchetypeBand.of("", 0, TREE_MAX_BRANCHES, TREE_BRANCHES, true),
    whole: true,
  },
};
