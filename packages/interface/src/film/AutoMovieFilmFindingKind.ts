import type { AutoMovieCompilerFindingKind } from "../compiler";

/** Film diagnostic finding kinds, including timeline overlap conditions. */
export type AutoMovieFilmFindingKind =
  | AutoMovieCompilerFindingKind
  | "stale"
  | "edit"
  | "framing"
  | "clearance"
  | "uncertain"
  | "optics"
  | "clock"
  | "presentation"
  | "audio"
  | "take"
  | "delivery"
  | "service";
