import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeLiddedCase } from "../../models/props/container/AutoMovieArchetypeLiddedCase";

/** Plywood accessory cases, by their inside size, board and weight. */
const SOURCE: string =
  "Thomann plywood accessory cases: 60 x 40 x 40 cm inside, 7 mm board, 10.5 kg (https://www.thomann.ie/thon_zubehoercase_60x40x40.htm); 100 x 40 x 40 cm inside, 14.4 kg (https://www.thomann.co.uk/thon_zubehoercase_1004040.htm); 120 x 40 x 40 cm inside, 10 mm board, 25.6 kg (https://ae.thomann.de/flyht_pro_accessory_case_120x40x40_wheel.htm)";

/**
 * The band of each lidded case dimension. An outside size is the inside size
 * and a board at either end, without the corner irons.
 */
export const LIDDED_CASE_BANDS: Readonly<
  Record<AutoMovieArchetypeLiddedCase.Dimension, IAutoMovieModelBand>
> = {
  width: AutoMovieArchetypeBand.metres(0.614, 1.22, SOURCE),
  height: AutoMovieArchetypeBand.metres(0.414, 0.42, SOURCE),
  depth: AutoMovieArchetypeBand.metres(0.414, 0.42, SOURCE),
  wall: AutoMovieArchetypeBand.metres(0.007, 0.01, SOURCE),
  mass: AutoMovieArchetypeBand.of("kg", 10.5, 25.6, SOURCE),
};
