import type { IAutoMovieModelLaw } from "@automovie/interface";

import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { solidBallDiameter } from "./solidBallDiameter";

/** A stone's diameter by its mass and its specific gravity. */
export const STONE_DIAMETER: IAutoMovieModelLaw<AutoMovieArchetypeProjectile.Dimension> = {
  source: "Solid sphere of a specific gravity",
  inputs: [
    { dimension: "mass", unit: "kg", minimum: 0 },
    { dimension: "gravity", unit: "", minimum: 0 },
  ],
  value: solidBallDiameter<AutoMovieArchetypeProjectile.Dimension>(
    { dimension: "mass" },
    { dimension: "gravity" },
  ),
  unit: "m",
};
