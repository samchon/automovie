import type { AutoMovieArchetypeFlower } from "../../../templates/nature/AutoMovieArchetypeFlower";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const FLOWER_UNITS: Readonly<Record<AutoMovieArchetypeFlower.Dimension, AutoMovieModelUnit>> = {
  height: "m", bloom: "m", leaf: "m", mass: "kg", radius: "m", tilt: "degrees",
  incline: "degrees", rise: "m",
};
