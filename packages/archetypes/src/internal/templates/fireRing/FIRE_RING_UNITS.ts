import type { AutoMovieArchetypeFireRing } from "../../../templates/nature/AutoMovieArchetypeFireRing";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const FIRE_RING_UNITS: Readonly<Record<AutoMovieArchetypeFireRing.Dimension, AutoMovieModelUnit>> = {
  diameter: "m", height: "m", wall: "m", mass: "kg",
};
