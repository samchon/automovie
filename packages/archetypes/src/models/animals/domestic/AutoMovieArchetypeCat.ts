import type { CreateCohortQuadrupedAffordance } from "../../../internal/quadruped-placement/CreateCohortQuadrupedAffordance";
import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createCatArchetype } from "../../../internal/quadruped-anatomy/createCatArchetype";

/** A bare adult domestic cat. */
export namespace AutoMovieArchetypeCat {
  /**
   * One bare adult domestic cat of the shared four-legged body, with two coarse
   * pinna plates.
   *
   * @param params Optional model identity, bare mass in kilograms and tempo.
   * @param seed Resolves omitted choices and tempo.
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
    readonly location: IAutoMovieCompilerLocation;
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
     * Stride-time coordinate from -1 to 1; supply it when no seed is given. The model keeps
     * it as the dimension `tempo`; give it to the gait as `body.tempo`.
     */
    tempo?: number;
  }
}
