import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { BOW_HOYT_SOURCE } from "./BOW_HOYT_SOURCE";

/**
 * A recurve model's brace band, the maker's for its length on a 25 in Grand
 * Prix riser (Hoyt, p. 15).
 */
export const BOW_BRACES: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeBow.Model,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeBow.Dimension, IAutoMovieModelBand>
        >
      >
    >
  >
> = {
  hoyt68: {
    brace: AutoMovieArchetypeBand.metres(
      8.5 * AutoMovieArchetypeUnits.INCH,
      9 * AutoMovieArchetypeUnits.INCH,
      BOW_HOYT_SOURCE,
    ),
  },
  hoyt70: {
    brace: AutoMovieArchetypeBand.metres(
      8.75 * AutoMovieArchetypeUnits.INCH,
      9.5 * AutoMovieArchetypeUnits.INCH,
      BOW_HOYT_SOURCE,
    ),
  },
};
