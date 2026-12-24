import type { AutoMovieViolationKind } from "@automovie/interface";

/** What a compiled population does not have as its design asked. */
export interface IPopulationFinding {
  kind: AutoMovieViolationKind;

  /** The place in the design; empty for the design itself. */
  path: string;

  /** Whether the path starts at the input that all populations share. */
  shared?: true;

  message: string;
  value: unknown;
}
