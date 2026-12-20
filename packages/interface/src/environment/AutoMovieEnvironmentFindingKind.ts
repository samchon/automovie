import type { AutoMovieCompilerFindingKind } from "../compiler";

/** First failing stage, including undeclared reads and layout witnesses. */
export type AutoMovieEnvironmentFindingKind =
  | AutoMovieCompilerFindingKind
  | "dependency"
  | "placement"
  | "support"
  | "clearance"
  | "passage"
  | "material"
  | "lighting";
