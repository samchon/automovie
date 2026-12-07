import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * Each hand-tool kind's bands, keyed by exactly the dimensions that kind
 * draws, so a kind's draw holds a number for each of them. A table knife
 * draws only its grip; its shape and mass come whole from a model.
 */
export type HandToolDrawBands = Readonly<{
  hammer: Readonly<Record<"length" | "gripDiameter" | "mass", IAutoMovieArchetypeBand>>;
  saw: Readonly<Record<"length" | "blade" | "gripDiameter" | "mass", IAutoMovieArchetypeBand>>;
  screwdriver: Readonly<Record<"length" | "blade" | "gripDiameter" | "mass", IAutoMovieArchetypeBand>>;
  spoon: Readonly<Record<"length" | "gripDiameter" | "mass", IAutoMovieArchetypeBand>>;
  fork: Readonly<Record<"length" | "gripDiameter" | "mass", IAutoMovieArchetypeBand>>;
  ladle: Readonly<Record<"length" | "bowl" | "gripDiameter" | "mass", IAutoMovieArchetypeBand>>;
  knife: Readonly<Record<"gripDiameter", IAutoMovieArchetypeBand>>;
  primingWire: Readonly<Record<"length" | "mass", IAutoMovieArchetypeBand>>;
}>;
