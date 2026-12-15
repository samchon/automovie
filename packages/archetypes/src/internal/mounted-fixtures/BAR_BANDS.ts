import type { AutoMovieArchetypeBar } from "../../architecture/structure/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { BAR_ADA } from "./BAR_ADA";
import { BAR_FIG } from "./BAR_FIG";

/** The band of each free dimension, by kind. */
export const BAR_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBar.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBar.Dimension, IAutoMovieArchetypeBand>>
    >
  >
> = {
  high: {
    height: AutoMovieArchetypeBand.metres(
      2.8,
      2.9,
      `${BAR_FIG}: upper edge 280 cm from the floor, adjustable to 290 cm`,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.028,
      0.028,
      `${BAR_FIG}: diameter 2.8 cm`,
    ),
    length: AutoMovieArchetypeBand.metres(
      2.4,
      2.4,
      `${BAR_FIG}: 240 cm between the attachments`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      40,
      80,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  grab: {
    height: AutoMovieArchetypeBand.metres(
      0.84,
      0.915,
      `${BAR_ADA} 609.4, top of the gripping surface 33 to 36 in (840 to 915 mm) above the floor`,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.032,
      0.051,
      `${BAR_ADA} 609.2.1, circular section 1-1/4 to 2 in (32 to 51 mm)`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.5,
      4,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  rail: {
    height: AutoMovieArchetypeBand.metres(
      0.865,
      0.965,
      `${BAR_ADA} 505.4, top of the gripping surface 34 to 38 in (865 to 965 mm) above the walking surface`,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.032,
      0.051,
      `${BAR_ADA} 505.7.1, circular section 1-1/4 to 2 in (32 to 51 mm)`,
    ),
    length: AutoMovieArchetypeBand.metres(
      1.2,
      3,
      "a run of level rail, not read at a source",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      8,
      25,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
