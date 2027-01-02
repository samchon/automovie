import type { AutoMovieArchetypeRock } from "../../../templates/nature/AutoMovieArchetypeRock";
import type { IAutoMovieModelBand } from "@automovie/interface";

export const ROCK_BANDS: Readonly<Record<AutoMovieArchetypeRock.Kind, Readonly<Record<AutoMovieArchetypeRock.Dimension, IAutoMovieModelBand>>>> = {
  cobble: {
    diameter: { minimum: 0.064, maximum: 0.256, unit: "m", source: { type: "estimate", reason: "Udden-Wentworth cobble size class." } },
    gravity: { minimum: 2.6, maximum: 2.72, unit: "", source: { type: "estimate", reason: "Granite specific gravity." } },
  },
  boulder: {
    diameter: { minimum: 0.256, maximum: 1.024, unit: "m", source: { type: "estimate", reason: "Udden-Wentworth boulder size class." } },
    gravity: { minimum: 2.6, maximum: 2.72, unit: "", source: { type: "estimate", reason: "Granite specific gravity." } },
  },
};
