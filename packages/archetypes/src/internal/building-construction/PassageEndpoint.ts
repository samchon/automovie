import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";

/**
 * An admitted passage endpoint: a bare anchor path or a physical opening.
 */
export type PassageEndpoint =
  | string
  | AutoMovieArchetypeEnvironment.IPassageOpeningEndpoint;
