import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createCatArchetype } from "../../../internal/quadruped-anatomy/createCatArchetype";
import type { CreateCohortQuadrupedAffordance } from "../../../internal/quadruped-placement/CreateCohortQuadrupedAffordance";
import type { AutoMovieArchetypeEquine } from "../equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";

/** A bare adult domestic cat. */
export namespace AutoMovieArchetypeCat {
  /**
   * One bare adult domestic cat of the shared four-legged body, with two coarse
   * pinna plates.
   *
   * @param params Optional model identity, bare mass in kilograms and build.
   * @param seed Unused by the one reference, whose every measure is fixed.
   * @returns The authored model and its measurement choices.
   */
  export function create(
    params: AutoMovieArchetypeCat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<CreateCohortQuadrupedAffordance> {
    return createCatArchetype(params, seed);
  }

  /** Optional independently authored instance data. */
  export interface IParams {
    readonly location?: IAutoMovieCompilerLocation;
    /** Model id used by ordinary staging and motion APIs. */
    id?: string;

    /**
     * Positive finite bare mass in kilograms. The fixed reference supplies 4.5
     * kg when absent.
     *
     * @exclusiveMinimum 0
     */
    mass?: number;

    /**
     * What makes this cat another breed, age or individual than the reference.
     * Another size or shape also needs `mass`.
     */
    build?: AutoMovieArchetypeQuadrupedBody.IBuild;

    /**
     * A harness or other tack, laid on this animal's own body. The whole weight
     * then needs `mass`.
     */
    tack?: AutoMovieArchetypeEquine.IWornTack;
  }
}
