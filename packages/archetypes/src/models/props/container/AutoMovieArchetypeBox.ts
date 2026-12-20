import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import { BOX_LOAD } from "../../../internal/container-geometry/BOX_LOAD";
import { BOX_UNITS } from "../../../internal/container-geometry/BOX_UNITS";
import { createBoxArchetype } from "../../../internal/container-geometry/createBoxArchetype";

/** A cardboard carton carried by its sides. */
export namespace AutoMovieArchetypeBox {
  /**
   * Build a cardboard carton with two side contacts and a stacking face.
   *
   * The box's width is along +X and its bottom is at y = 0. With `sideHandles:
   * true`, two round bars run along the depth at half height, with mounts that
   * join them to the carton. The `left` and `right` affordances sit at the bar
   * centres. The default places those affordances on the carton walls and uses a
   * single box collider.
   *
   * @param params Load, fixed dimensions, and whether to add round side handles.
   * @param seed Optional stream identity for a surrounding composition.
   * @returns The carton declaration, including the contents in the carried mass.
   */
  export function create(
    params: AutoMovieArchetypeBox.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBox.Affordance,
    AutoMovieArchetypeBox.Dimension
  > {
    return createBoxArchetype(params, seed);
  }

  /** Authored payload limit of this carton design, kilograms. */
  export const LOAD: number = BOX_LOAD;

  /**
   * The affordance ids:
   *
   * - `left`, `right`: the +X and -X side walls or the centres of the optional
   *   round handles, at half height.
   * - `top`: the upper face, on which another object rests.
   * - `front`: the `+Z` face, pushed or leaned on.
   */
  export type Affordance = "left" | "right" | "top" | "front";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`, `depth`: along `+X`, `+Y` and `+Z`.
   * - `mass`: the empty carton, kilograms.
   * - `load`: the contents, kilograms.
   */
  export type Dimension = "width" | "height" | "depth" | "mass" | "load";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BOX_UNITS;

  /** Box dimensions, load and the optional supported side handles. */
  export interface IParams extends Record<Exclude<Dimension, "load">, number> {
    location: IAutoMovieCompilerLocation;
    /** Scene model id. Uses `box` when omitted. */
    id?: string;

    /** Added contents, from zero to 25 kilograms. The default is zero. */
    load?: number;

    /**
     * Add a round 36 mm-diameter handle supported by two mounts on each side.
     * The grip is centred along 220 mm of the bar. The default is false and
     * preserves the side-wall contacts.
     */
    sideHandles?: boolean;
  }
}
