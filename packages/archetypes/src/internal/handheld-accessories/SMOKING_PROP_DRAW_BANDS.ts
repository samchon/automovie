import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { SmokingPropDrawData } from "./SmokingPropDrawData";

import type { SmokingPropDrawKind } from "./SmokingPropDrawKind";
import type { SmokingPropDrawDimension } from "./SmokingPropDrawDimension";

/**
 * The band of each free dimension, by kind; a lighter's are its model's.
 */
export const SMOKING_PROP_DRAW_BANDS: Readonly<
  Record<SmokingPropDrawKind, Readonly<Partial<Record<SmokingPropDrawDimension, IAutoMovieArchetypeBand>>>>
> = {
  cigarette: {
    length: AutoMovieArchetypeBand.metres(
      0.07,
      0.1,
      SmokingPropDrawData.CIGARETTE,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.0079,
      0.0079,
      SmokingPropDrawData.CIGARETTE,
      true,
    ),
    filter: AutoMovieArchetypeBand.metres(
      0.02,
      0.027,
      SmokingPropDrawData.CIGARETTE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.0008,
      0.001,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  lighter: {},
};
