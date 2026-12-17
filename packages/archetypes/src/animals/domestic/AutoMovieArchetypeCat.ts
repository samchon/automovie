import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createCatArchetype } from "../../internal/quadruped-anatomy/createCatArchetype";
import type { CreateCohortQuadrupedAffordance } from "../../internal/quadruped-placement/CreateCohortQuadrupedAffordance";
import { type AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";

/** A bare adult domestic cat. */
export namespace AutoMovieArchetypeCat {
  /**
   * One bare adult domestic cat of the shared four-legged body, with two coarse
   * pinna plates.
   *
   * @param params Optional model identity and bare mass in kilograms.
   * @param seed Unused by the fixed shape.
   * @returns The cat or the findings for its mass.
   */
  export function create(
    params: AutoMovieArchetypeCat.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    CreateCohortQuadrupedAffordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > {
    return createCatArchetype(params, seed);
  }

  /** Optional independently authored instance data. */
  export interface IParams {
    /** Model id used by ordinary staging and motion APIs. */
    id?: string;

    /**
     * Positive finite bare mass in kilograms. The fixed reference supplies 4.5
     * kg when absent.
     *
     * @exclusiveMinimum 0
     */
    mass?: number;
  }
}
