import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import { HURDLE_HEIGHTS } from "./HURDLE_HEIGHTS";
import { HURDLE_SHARED } from "./HURDLE_SHARED";

/**
 * Each race's bands, its height with the shared width, the table
 * every producer draws from and the gallery lists.
 */
export const HURDLE_BANDS: Readonly<
  Record<AutoMovieArchetypeHurdle.Race, Readonly<Partial<Record<AutoMovieArchetypeHurdle.Dimension, IAutoMovieModelBand>>>>
> = {
  men110: { ...HURDLE_SHARED, height: HURDLE_HEIGHTS.men110 },
  women100: { ...HURDLE_SHARED, height: HURDLE_HEIGHTS.women100 },
  men400: { ...HURDLE_SHARED, height: HURDLE_HEIGHTS.men400 },
  women400: { ...HURDLE_SHARED, height: HURDLE_HEIGHTS.women400 },
};
