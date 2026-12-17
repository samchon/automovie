import type { IAutoMovieModelBand } from "@automovie/interface";

/**
 * Each hand-tool kind's bands, keyed by exactly the dimensions that kind
 * draws, so a kind's draw holds a number for each of them. A table knife
 * draws only its grip; its shape and mass come whole from a model.
 */
export type HandToolDrawBands = Readonly<{
  hammer: Readonly<Record<"length" | "gripDiameter" | "mass", IAutoMovieModelBand>>;
  saw: Readonly<Record<"length" | "blade" | "gripDiameter" | "mass", IAutoMovieModelBand>>;
  screwdriver: Readonly<Record<"length" | "blade" | "gripDiameter" | "mass", IAutoMovieModelBand>>;
  spoon: Readonly<Record<"length" | "gripDiameter" | "mass", IAutoMovieModelBand>>;
  fork: Readonly<Record<"length" | "gripDiameter" | "mass", IAutoMovieModelBand>>;
  ladle: Readonly<Record<"length" | "bowl" | "gripDiameter" | "mass", IAutoMovieModelBand>>;
  knife: Readonly<Record<"gripDiameter", IAutoMovieModelBand>>;
  primingWire: Readonly<Record<"length" | "mass", IAutoMovieModelBand>>;
}>;
