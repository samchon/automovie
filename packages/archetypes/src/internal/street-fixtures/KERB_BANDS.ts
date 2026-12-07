import type { AutoMovieArchetypeKerb } from "../../architecture/AutoMovieArchetypeKerb";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { KERB_HB2 } from "./KERB_HB2";
import { KERB_IRC } from "./KERB_IRC";
import { KERB_UPSTAND } from "./KERB_UPSTAND";

/** The band of each free dimension, by kind. */
export const KERB_BANDS: Readonly<
  Record<
    AutoMovieArchetypeKerb.Kind,
    Readonly<
      Record<AutoMovieArchetypeKerb.Dimension, IAutoMovieArchetypeBand>
    >
  >
> = {
  kerb: {
    height: AutoMovieArchetypeBand.metres(
      0.1,
      0.15,
      KERB_UPSTAND,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.125,
      0.125,
      KERB_HB2,
    ),
    length: AutoMovieArchetypeBand.metres(
      0.915,
      0.915,
      KERB_HB2,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      72,
      72,
      `${KERB_HB2}: the whole unit, its bedded part below the road not modelled`,
    ),
  },
  step: {
    height: AutoMovieArchetypeBand.metres(
      0.196,
      0.196,
      `${KERB_IRC}: the riser's limit, which the model takes`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.254,
      0.254,
      `${KERB_IRC}: the tread's limit, which the model takes`,
    ),
    length: AutoMovieArchetypeBand.metres(
      0.9,
      1.2,
      "a step's width; the code read sets the riser and the tread only",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      40,
      150,
      "a concrete or timber step; no source read gives a weight",
      true,
    ),
  },
};
