import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

import { CAT_COLORS } from "../../../internal/quadruped-anatomy/CAT_COLORS";
import { createCatArchetype } from "../../../internal/quadruped-anatomy/createCatArchetype";
import type { CreateCohortQuadrupedAffordance } from "../../../internal/quadruped-placement/CreateCohortQuadrupedAffordance";
import type { AutoMovieArchetypeEquid } from "../equid/AutoMovieArchetypeEquid";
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

  /** What has a color of its own: the `coat` and the `tail`. */
  export type Colored = keyof typeof CAT_COLORS;

  /** The authored colors of a cat whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = CAT_COLORS;

  /** Optional independently authored instance data. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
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

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * A harness or other tack, laid on this animal's own body. The whole weight
     * then needs `mass`.
     */
    tack?: AutoMovieArchetypeEquid.IWornTack;
  }
}
