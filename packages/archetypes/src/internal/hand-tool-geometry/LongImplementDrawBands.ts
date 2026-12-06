import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * Each long implement's bands, keyed by exactly the dimensions that kind
 * draws, so a kind's draw holds a number for each of them. A fishing rod
 * draws only its grip; its length and mass come whole from a model.
 */
export type LongImplementDrawBands = Readonly<{
  sling: Readonly<Record<"length" | "shaftDiameter" | "pouchLength" | "pouchWidth" | "launchSpeed" | "mass", IAutoMovieArchetypeBand>>;
  atlatl: Readonly<Record<"length" | "width" | "spurSetback" | "gripSetback" | "launchSpeed" | "mass", IAutoMovieArchetypeBand>>;
  spongeRammer: Readonly<Record<"length" | "shaftDiameter" | "mass", IAutoMovieArchetypeBand>>;
  worm: Readonly<Record<"length" | "shaftDiameter" | "mass", IAutoMovieArchetypeBand>>;
  trailHandspike: Readonly<Record<"length" | "mass", IAutoMovieArchetypeBand>>;
  forestAxe: Readonly<Record<"length" | "edge" | "headLength" | "headMass" | "mass", IAutoMovieArchetypeBand>>;
  fishingRod: Readonly<Record<"shaftDiameter", IAutoMovieArchetypeBand>>;
  broom: Readonly<Record<"length" | "shaftDiameter" | "mass", IAutoMovieArchetypeBand>>;
  mop: Readonly<Record<"length" | "shaftDiameter" | "mass", IAutoMovieArchetypeBand>>;
  shovel: Readonly<Record<"length" | "shaftDiameter" | "mass", IAutoMovieArchetypeBand>>;
}>;
