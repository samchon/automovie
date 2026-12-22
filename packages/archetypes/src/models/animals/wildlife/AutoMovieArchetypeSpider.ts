import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SPIDER_REFERENCE } from "../../../internal/spider-geometry/SPIDER_REFERENCE";
import { SPIDER_UNITS } from "../../../internal/spider-geometry/SPIDER_UNITS";
import { createSpiderArchetype } from "../../../internal/spider-geometry/createSpiderArchetype";

/** Declares a large ground spider standing on its eight legs. */
export namespace AutoMovieArchetypeSpider {
  /**
   * Declare a spider at rest: a fore body and an abdomen on four pairs of
   * legs whose knees stand above the back.
   *
   * The origin lies on the floor under the joint of the two bodies, and the
   * spider faces `+Z`. Every other size is an authored share of the body's
   * length. The abdomen does not move on the fore body.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSpider.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSpider.Affordance,
    AutoMovieArchetypeSpider.Dimension
  > {
    return createSpiderArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `<side>Leg<n>Joint1`: a leg's ball joint at the fore body, `leftLeg1`
   *   in front to `leftLeg4` behind; `+X` is left.
   * - `<side>Leg<n>Joint2`: the same leg's knee.
   * - The feet are the entity's effectors `leftLeg1` to `rightLeg4`.
   */
  export type Affordance = `${string}Joint${number}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `length`: the body from its front to the end of its abdomen, without
   *   the legs.
   * - `mass`: the whole spider, kilograms.
   */
  export type Dimension =
    | "length"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `spider`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SPIDER_UNITS;

  /** One authored layout to pass to {@link create}; it was not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    SPIDER_REFERENCE;
}
