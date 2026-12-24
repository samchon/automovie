import type { IAutoMovieHumanScalpPoint } from "./IAutoMovieHumanScalpPoint";

/** Parting of the hair. No hair takes its way from a lock across it. */
export interface IAutoMovieHumanHairPart {
  /** Name of the part, unique in its style. */
  name: string;

  /**
   * Points of the line from front to back. It goes on past the first one to the
   * face and ends at the last one, behind which both sides mix.
   *
   * @minItems 2
   */
  points: readonly IAutoMovieHumanScalpPoint[];
}
