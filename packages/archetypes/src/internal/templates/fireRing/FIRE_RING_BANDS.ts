import type { AutoMovieArchetypeFireRing } from "../../../templates/nature/AutoMovieArchetypeFireRing";
import type { IAutoMovieModelValue } from "@automovie/interface";

export const FIRE_RING_BANDS: Readonly<Record<AutoMovieArchetypeFireRing.Kind, Readonly<Record<AutoMovieArchetypeFireRing.Dimension, IAutoMovieModelValue>>>> = {
  campground: {
    diameter: { value: 30 * 0.0254, unit: "m", source: { type: "document", title: "Belson 30 in fire ring", place: "diameter" } },
    height: { value: 8 * 0.0254, unit: "m", source: { type: "document", title: "Belson 30 in fire ring", place: "height" } },
    wall: { value: (3 / 16) * 0.0254, unit: "m", source: { type: "document", title: "Belson 30 in fire ring", place: "wall" } },
    mass: { value: 42 * 0.45359237, unit: "kg", source: { type: "document", title: "Belson 30 in fire ring", place: "mass" } },
  },
};
