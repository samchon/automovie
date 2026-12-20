import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { HATCH_BANDS } from "../../../internal/building-openings/HATCH_BANDS";
import { HATCH_UNITS } from "../../../internal/building-openings/HATCH_UNITS";
import { createHatchArchetype } from "../../../internal/building-openings/createHatchArchetype";

/**
 * Constructs a steel roof hatch with a hinged cover, underside push site and
 * fixed opening.
 */
export namespace AutoMovieArchetypeHatch {
  /**
   * Build a steel roof hatch with its curb at model Y zero.
   *
   * The `hinge` runs along the `-Z` curb and turns the cover through 70 degrees
   * around `-X`, raising the `+Z` edge. The underside `push` travels with the
   * cover. The opening stays on the fixed curb plane.
   *
   * @param params Optional scene ID and finite mass within the band. The default
   *   ID is `hatch`.
   * @param seed Compiler seed for free measurements and options. Supply all
   *   free inputs when no enclosing seed is available.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHatch.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHatch.Affordance,
    AutoMovieArchetypeHatch.Dimension
  > {
    return createHatchArchetype(params, seed);
  }

  /** Cover `hinge`, its moving underside `push`, and fixed roof `opening`. */
  export type Affordance = "hinge" | "push" | "opening";

  /** The hatch's authorable whole mass in kilograms. */
  export type Dimension = "mass";

  /** Kilograms for the hatch's mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = HATCH_UNITS;

  /** Optional scene ID and finite mass in the hatch band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    readonly location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `hatch`. */
    id?: string;
  }

  /** The admitted 50 to 83 kilogram range for the fixed roof hatch. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> =
    HATCH_BANDS;
}
