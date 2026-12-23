import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import { hurdleHeightBand } from "./hurdleHeightBand";

/** The height band of each race. */
export const HURDLE_HEIGHTS: Readonly<Record<AutoMovieArchetypeHurdle.Race, IAutoMovieModelBand>> = {
  men110: hurdleHeightBand(1.067, "men's 110 m"),
  women100: hurdleHeightBand(0.838, "women's 100 m"),
  men400: hurdleHeightBand(0.914, "men's 400 m"),
  women400: hurdleHeightBand(0.762, "women's 400 m"),
};
