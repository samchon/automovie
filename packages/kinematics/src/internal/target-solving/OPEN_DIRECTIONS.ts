import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
} from "@automovie/interface";

/** Nothing is asked in any direction. */
export const OPEN_DIRECTIONS: AutoMovieResolvedNumbers<IAutoMovieDirections> = {
  x: { type: "open" },
  y: { type: "open" },
  z: { type: "open" },
  turnX: { type: "open" },
  turnY: { type: "open" },
  turnZ: { type: "open" },
};
