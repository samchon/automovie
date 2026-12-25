import type { AutoMovieArchetypeSnowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";

/**
 * What a snowboard measures where its author says nothing, metres and degrees.
 *
 * `length`, `waist` and `stance` are the Burton Custom Camber 154's
 * (https://www.burton.com/en-us/products/mens-burton-custom-camber-snowboard-106881).
 * The bindings are estimated.
 */
export const SNOWBOARD_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSnowboard.Shape, number>
> = {
  length: 1.54,
  waist: 0.25,
  stance: 0.53,
  endLength: 0.2,
  padHeight: 0.015,
  padDepth: 0.13,
  instep: 0.13,
  strapWidth: 0.05,
  strapThickness: 0.006,
  backHeight: 0.24,
  backThickness: 0.01,
  opening: 120,
};
