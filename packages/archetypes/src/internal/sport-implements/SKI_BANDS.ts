import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSki } from "../../sport/equipment/AutoMovieArchetypeSki";
import { SKI_LINE_SOURCE } from "../wearable-geometry/SKI_LINE_SOURCE";
import { SKI_ROSSIGNOL_SOURCE } from "../wearable-geometry/SKI_ROSSIGNOL_SOURCE";

/** The band of each free ski dimension. */
export const SKI_BANDS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeSki.Dimension, "length">,
    IAutoMovieArchetypeBand
  >
> = {
  thickness: AutoMovieArchetypeBand.metres(0.015, 0.03, SKI_ROSSIGNOL_SOURCE),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    1.84,
    1.84,
    `${SKI_LINE_SOURCE}: 1840 g at 175 cm, the model takes it for every length`,
  ),
};
