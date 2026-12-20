import type { AutoMovieCompilerFindingKind } from "../compiler";

/** Film failures, including GES ges-timeline-tree.c:735–762 overlap errors. */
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
