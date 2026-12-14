import type { IAutoMovieAffordance } from "@automovie/interface";

/** The kinds whose travel moves parts and carried affordances. */
export const ARTICULATION_KINDS: readonly IAutoMovieAffordance["kind"][] = [
  "hinge",
  "slider",
  "knob",
  "button",
  "trigger",
  "crank",
  "wheel",
  "pedal",
];
