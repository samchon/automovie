import type { IAutoMovieAffordance } from "@automovie/interface";

/**
 * The kinds whose travel is an angle in degrees.
 */
export const ARTICULATION_TURNING: ReadonlySet<IAutoMovieAffordance["kind"]> = new Set<
  IAutoMovieAffordance["kind"]
>(["hinge", "knob", "crank", "wheel"]);
