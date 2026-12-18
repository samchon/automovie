import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeHighChair } from "../../models/furniture/AutoMovieArchetypeHighChair";

const ANTILOP: string =
  "IKEA ANTILOP high chair: width 56 cm, depth 59 cm, height 90 cm, seat height 54 cm, seat width 25 cm and depth 22 cm (https://www.ikea.com.tr/en/p89041709)";

/**
 * Recorded ANTILOP footprint and seat geometry with a provisional empty mass
 * interval.
 */
export const HIGH_CHAIR_BANDS: Readonly<
  Record<AutoMovieArchetypeHighChair.Dimension, IAutoMovieModelBand>
> = {
  width: AutoMovieArchetypeBand.metres(0.56, 0.56, ANTILOP),
  depth: AutoMovieArchetypeBand.metres(0.59, 0.59, ANTILOP),
  height: AutoMovieArchetypeBand.metres(0.9, 0.9, ANTILOP),
  seatHeight: AutoMovieArchetypeBand.metres(0.54, 0.54, ANTILOP),
  seatWidth: AutoMovieArchetypeBand.metres(0.25, 0.25, ANTILOP),
  seatDepth: AutoMovieArchetypeBand.metres(0.22, 0.22, ANTILOP),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    2.5,
    4,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
