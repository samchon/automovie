import type { IAutoMovieHumanPair } from "../anatomy";
import type { IAutoMovieHumanEarPlate } from "./IAutoMovieHumanEarPlate";

/**
 * Independent construction choices on a measured person.
 *
 * An omitted part or side uses its anatomical profile. An unavailable
 * implementation or revision leaves that side at its default and reports
 * the selection path. An empty selection changes no part.
 */
export interface IAutoMovieHumanParts {
  readonly ears?: Readonly<Partial<IAutoMovieHumanPair<IAutoMovieHumanParts.IEar>>>;
}

export namespace IAutoMovieHumanParts {
  /**
   * The auricle and its hollow share the tragion and one outline.
   *
   * Both processes resolve the same factory and revision. "anatomical"
   * revision "1" uses the measured ear without an outline. "outline"
   * revision "1" requires a closed radial profile in the ear plate.
   */
  export interface IEar {
    /** Implementation identifier within the ear factories. */
    readonly factory: string;
    /** Exact implementation revision. */
    readonly revision: string;
    /**
     * Positive dimensionless radii at equal fractions of one turn, starting
     * below the concha and going up the back on either side. Omit the repeated
     * endpoint. The profile fits the measured length and plate breadth.
     *
     * @minItems 3
     */
    readonly reach?: readonly number[];
    /** Deform the selected shell and hollow together about the tragion. */
    readonly plate?: IAutoMovieHumanEarPlate;
  }
}
