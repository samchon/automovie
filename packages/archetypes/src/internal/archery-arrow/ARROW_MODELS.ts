import type { AutoMovieArchetypeArrow } from "../../models/archery/AutoMovieArchetypeArrow";

/**
 * Historical war arrow specimens whole:
 *
 * - `westminster`: the Westminster Abbey arrow, 11 mm across at the shoulder
 *   and 50 g (Aston and Spencer, pp. 27-29).
 * - `az472`: Mary Rose arrow AZ472/19, 62.5 g (Aston and Spencer, pp. 27-29).
 */
export const ARROW_MODELS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeArrow.Model, "specimen">,
    Readonly<Partial<Record<AutoMovieArchetypeArrow.Dimension, number>>>
  >
> = {
  westminster: { diameter: 0.011, mass: 0.05 },
  az472: { mass: 0.0625 },
};
