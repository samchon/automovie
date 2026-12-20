import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { DISCUS_BANDS } from "../../../internal/sport-implements/DISCUS_BANDS";
import { DISCUS_UNITS } from "../../../internal/sport-implements/DISCUS_UNITS";
import { createDiscusArchetype } from "../../../internal/sport-implements/createDiscusArchetype";

/** Canonical producer and authoring contract for Discus. */
export namespace AutoMovieArchetypeDiscus {
  /**
   * The categories:
   *
   * - `men`: the men's discus, 219 to 221 mm across and 2 kg.
   * - `women`: the women's discus, 180 to 182 mm across and 1 kg.
   */
  export type Kind = "men" | "women";

  /**
   * The affordance ids:
   *
   * - `grip`: the disc held flat from above, its thickness the aperture.
   * - `rim`: the top of the rim toward `+Z`, where the fingertips hook.
   */
  export type Affordance = "grip" | "rim";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `diameter`: across the rim.
   * - `thickness`: at the centre.
   * - `mass`: kilograms.
   */
  export type Dimension = "diameter" | "thickness" | "mass";

  /**
   * The parameters: the category, and any free dimension fixed to a value
   * inside its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    /** Which category. */
    kind: Kind;

    /** The model's id, unique in a scene; `discus` when absent. */
    id?: string;
  }

  /** Every category, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["men", "women"];

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = DISCUS_UNITS;

  /** The band of each free dimension, by category. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = DISCUS_BANDS;

  /**
   * A competition discus, the men's or the women's.
   *
   * It lies flat on the floor, its centre over the origin. `grip` is the disc
   * as the throwing hand holds it, laid flat on its top with the fingertips
   * over the rim, its thickness the aperture; `rim` is the edge the fingertips
   * hook, toward `+Z`.
   *
   * @param params The category and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.Draws within each free dimension's band. Omit for midpoints.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeDiscus.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDiscus.Affordance,
    AutoMovieArchetypeDiscus.Dimension
  > {
    return createDiscusArchetype(params, seed);
  }
}
