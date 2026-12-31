import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFloorSlider } from "../../../../templates/gym/AutoMovieArchetypeFloorSlider";

/** The unit of each dimension of a floor slider. */
export const FLOOR_SLIDER_UNITS: Readonly<
  Record<AutoMovieArchetypeFloorSlider.Dimension, AutoMovieModelUnit>
> = { diameter: "m", thickness: "m", base: "m", mass: "kg" };
