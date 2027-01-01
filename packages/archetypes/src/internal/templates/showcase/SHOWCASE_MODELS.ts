import type { AutoMovieArchetypeShowcase } from "../../../templates/furniture/AutoMovieArchetypeShowcase";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const SHOWCASE_MODELS: Readonly<
  Record<Exclude<AutoMovieArchetypeShowcase.Model, "specimen">, Readonly<Record<"length" | "mass", number>>>
> = {
  "PW/SC482": { length: 48 * AutoMovieArchetypeUnits.INCH, mass: 170 * AutoMovieArchetypeUnits.POUND },
  "PW/SC702": { length: 70 * AutoMovieArchetypeUnits.INCH, mass: 190 * AutoMovieArchetypeUnits.POUND },
};
