import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { RAMP_BANDS } from "../../../internal/building-access/RAMP_BANDS";
import { RAMP_LANDING } from "../../../internal/building-access/RAMP_LANDING";
import { RAMP_UNITS } from "../../../internal/building-access/RAMP_UNITS";
import { createRampArchetype } from "../../../internal/building-access/createRampArchetype";

/** Creates a straight incline with a level top landing. */
export namespace AutoMovieArchetypeRamp {
  /**
   * Creates a straight ramp that rises along `+Z` from nominal floor level.
   *
   * The `slope` contact spans the full staging plane to `top`, with its normal
   * inclined. The slab begins above the nominal toe to keep its thickness above
   * the floor. `landing` covers the level platform beyond `top`.
   *
   * @param params Scene ID and any fixed rise, slope, width or total mass.
   * @param seed Compiler seed for free measurements and options. Supply all
   *   free inputs when no enclosing seed is available.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRamp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRamp.Affordance,
    AutoMovieArchetypeRamp.Dimension
  > {
    return createRampArchetype(params, seed);
  }

  /** Fixed depth of the top landing along `+Z`, 1.525 m. */
  export const LANDING: number = RAMP_LANDING;

  /**
   * Names three contacts for staging travel up the ramp.
   *
   * `slope` is the full nominal inclined surface, `top` its uphill edge facing
   * `-Z`, and `landing` the level surface beyond that edge.
   */
  export type Affordance = "slope" | "top" | "landing";

  /**
   * Measurements of the flight and the full ramp body.
   *
   * `slope` is rise divided by horizontal run. `run` and inclined `length` are
   * compiler-resolved in metres. `rise` is the landing height in metres,
   * `width` the width across the run in metres, and `mass` the whole model's
   * kilograms.
   */
  export type Dimension = "run" | "length" | "slope" | "rise" | "width" | "mass";

  /**
   * A ratio for `slope`, metres for `run`, `length`, `rise` and `width`, and
   * kilograms for `mass`.
   */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RAMP_UNITS;

  /**
   * Sets optional fixed ramp dimensions and the scene ID.
   *
   * Supply width and mass. The compiler resolves run and inclined length.
   */
  export interface IParams extends Partial<Record<Exclude<Dimension, "run" | "length">, number>> {
    readonly location: IAutoMovieCompilerLocation;
    width: number;
    mass: number;

    /** Scene-unique model ID. Defaults to `ramp`. */
    id?: string;
  }

  /**
   * Slope and rise can be drawn within these intervals.
   */
  export const BANDS: Readonly<Record<"slope" | "rise", IAutoMovieModelBand>> =
    RAMP_BANDS;
}
