import type { IAutoMovieModelBand } from "@automovie/interface";

/**
 * Each long implement's bands, keyed by exactly the dimensions that kind
 * draws, so a kind's draw holds a number for each of them. A fishing rod
 * draws only its grip; its length and mass come whole from a model.
 */
export type LongImplementDrawBands = Readonly<{
  sling: Readonly<Record<"length" | "shaftDiameter" | "pouchLength" | "pouchWidth" | "mass", IAutoMovieModelBand>>;
  atlatl: Readonly<Record<"length" | "width" | "spurSetback" | "gripSetback" | "mass", IAutoMovieModelBand>>;
  spongeRammer: Readonly<Record<"length" | "shaftDiameter" | "mass", IAutoMovieModelBand>>;
  worm: Readonly<Record<"length" | "shaftDiameter" | "mass", IAutoMovieModelBand>>;
  trailHandspike: Readonly<Record<"length" | "mass", IAutoMovieModelBand>>;
  forestAxe: Readonly<Record<"length" | "edge" | "headLength" | "headMass" | "mass", IAutoMovieModelBand>>;
  fishingRod: Readonly<Record<"shaftDiameter", IAutoMovieModelBand>>;
  broom: Readonly<Record<"length" | "shaftDiameter" | "mass", IAutoMovieModelBand>>;
  mop: Readonly<Record<"length" | "shaftDiameter" | "mass", IAutoMovieModelBand>>;
  shovel: Readonly<Record<"length" | "shaftDiameter" | "mass", IAutoMovieModelBand>>;
}>;
