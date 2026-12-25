import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import { noted } from "../authored-measures/noted";
import { HURDLE_RULE_SOURCE } from "./HURDLE_RULE_SOURCE";

type Bands = Readonly<
  Partial<Record<AutoMovieArchetypeHurdle.Dimension, IAutoMovieModelBand>>
>;

/** A race's hurdle: its height, to 3 mm either way, and the width all races share. */
const race = (metres: number, name: string): Bands => ({
  height: AutoMovieArchetypeBand.metres(
    metres - 0.003,
    metres + 0.003,
    noted(
      HURDLE_RULE_SOURCE,
      `the ${name} ${metres.toFixed(3)} m, with a 3 mm tolerance above and below`,
    ),
  ),
  width: AutoMovieArchetypeBand.metres(
    1.18,
    1.2,
    noted(HURDLE_RULE_SOURCE, "1.18 to 1.20 m wide"),
  ),
});

/** The band of each dimension that a race's rule measures. */
export const HURDLE_BANDS: Readonly<Record<AutoMovieArchetypeHurdle.Kind, Bands>> = {
  men110: race(1.067, "men's 110 m"),
  women100: race(0.838, "women's 100 m"),
  men400: race(0.914, "men's 400 m"),
  women400: race(0.762, "women's 400 m"),
};
