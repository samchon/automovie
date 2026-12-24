import { IAutoMovieAffordance } from "@automovie/interface";

/**
 * The kinds that may move the other way from rest by their `reverse`.
 */
export const REVERSIBLE: ReadonlySet<IAutoMovieAffordance["kind"]> = new Set([
  "hinge",
  "knob",
  "slider",
  "wheel",
]);
