import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createCatArchetype } from "../../../internal/quadruped-anatomy/createCatArchetype";
import { type AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";

/** A bare adult domestic cat. */
export namespace AutoMovieArchetypeCat {
  /**
   * One bare adult domestic cat of the shared four-legged body, with two coarse
   * pinna plates.
   *
   * @param params Optional model identity, bare mass in kilograms and tempo.
   * @param seed Draws an omitted tempo; the shape is fixed.
   * @returns The cat or the findings for its mass and tempo.
   */
  export function create(
    params: AutoMovieArchetypeCat.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeQuadrupedBody.Bone,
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

    /**
     * Stride-time coordinate from -1 to 1; zero without a seed. The model keeps
     * it as the dimension `tempo`; give it to the gait as `body.tempo`.
     */
    tempo?: number;
  }
}
