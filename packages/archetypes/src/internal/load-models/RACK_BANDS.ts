import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { RACK_IPF } from "./RACK_IPF";

/**
 * The band of each free dimension, by kind.
 *
 * Pin 28 is the last 25 mm step from the lowest rest to the highest, 1.00 m to
 * 1.70 m.
 */
export const RACK_BANDS: Readonly<
  Record<
    AutoMovieArchetypeRack.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeRack.Dimension, IAutoMovieModelBand>>>
  >
> = {
  squat: {
    pin: { unit: "", minimum: 0, maximum: 28, whole: true, source: RACK_IPF },
    pitch: AutoMovieArchetypeBand.metres(0.025, 0.025, RACK_IPF),
  },
};
