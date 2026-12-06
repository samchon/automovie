import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeUnevenBars } from "../../gym/AutoMovieArchetypeUnevenBars";
import { UNEVEN_BARS_NORMS_SOURCE } from "./UNEVEN_BARS_NORMS_SOURCE";

/** The uneven bars' standard-height competition setup and a provisional model mass. */
export const UNEVEN_BARS_BANDS: Readonly<
  Record<AutoMovieArchetypeUnevenBars.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(2.39, 2.41, UNEVEN_BARS_NORMS_SOURCE),
  diameter: AutoMovieArchetypeBand.metres(
    0.0392,
    0.0404,
    UNEVEN_BARS_NORMS_SOURCE,
  ),
  lowHeight: AutoMovieArchetypeBand.metres(1.74, 1.76, UNEVEN_BARS_NORMS_SOURCE),
  highHeight: AutoMovieArchetypeBand.metres(
    2.54,
    2.56,
    UNEVEN_BARS_NORMS_SOURCE,
  ),
  diagonal: AutoMovieArchetypeBand.metres(1.3, 1.81, UNEVEN_BARS_NORMS_SOURCE),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    100,
    120,
    "Provisional model mass. SPIETH Munich lists a 121 kg shipping weight (https://www.spieth-gymnastics.com/uneven-bars-munich/1383220).",
    true,
  ),
};
