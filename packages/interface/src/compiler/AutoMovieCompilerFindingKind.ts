/** Admission and query failures shared by all compiler families. */
export type AutoMovieCompilerFindingKind =
  | "duplicate"
  | "reference"
  | "function"
  | "unsupported"
  | "cycle"
  | "range";
