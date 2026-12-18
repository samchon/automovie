import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";

/** Each length LINE Blend lists, metres, the default first. */
export const SKI_LENGTHS: Readonly<
  Record<
    AutoMovieArchetypeSki.Length,
    Readonly<Record<Extract<AutoMovieArchetypeSki.Dimension, "length">, number>>
  >
> = {
  "163cm": { length: 163 * AutoMovieArchetypeUnits.CENTIMETRE },
  "169cm": { length: 169 * AutoMovieArchetypeUnits.CENTIMETRE },
  "175cm": { length: 175 * AutoMovieArchetypeUnits.CENTIMETRE },
  "180cm": { length: 180 * AutoMovieArchetypeUnits.CENTIMETRE },
};
