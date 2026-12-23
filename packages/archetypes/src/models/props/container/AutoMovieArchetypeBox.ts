import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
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

  /**
   * An authored payload rating, kilograms, for the `rating` of a carton whose
   * maker gives none.
   */
  export const LOAD: number = BOX_LOAD;

  /**
   * The affordance ids:
   *
   * - `left`, `right`: the +X and -X side walls or the centres of the optional
   *   round handles, at half height.
   * - `top`: the upper face, on which another object rests.
   * - `front`: the `+Z` face, pushed or leaned on.
   *
   * With `flaps`, also:
   *
   * - `flapFront`, `flapBack`, `flapLeft`, `flapRight`: the top flaps' hinges,
   *   each opening 180 degrees; the front and back flaps lie over the side ones.
   * - `flapFrontEdge`, `flapBackEdge`, `flapLeftEdge`, `flapRightEdge`: a pinch
   *   on each flap's free edge.
   * - `seamLine`: the taped seam along the top where the front and back flaps
   *   meet, from `-X` to `+X`.
   */
  export type Affordance =
    | "left"
    | "right"
    | "top"
    | "front"
    | "flapFront"
    | "flapBack"
    | "flapLeft"
    | "flapRight"
    | "flapFrontEdge"
    | "flapBackEdge"
    | "flapLeftEdge"
    | "flapRightEdge"
    | "seamLine";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`, `depth`: along `+X`, `+Y` and `+Z`.
   * - `mass`: the empty carton, kilograms.
   * - `load`: the contents, kilograms, filling a solid carton and lying on the
   *   floor of one with flaps.
   * - `rating`: the most the carton may hold, kilograms.
   * - `board`, `minorReach`: with flaps, the board's thickness and how far the
   *   side flaps reach over the top.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "mass"
    | "load"
    | "rating"
    | "board"
    | "minorReach";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BOX_UNITS;

  /** The top flaps of an openable carton, metres. */
  export interface IFlaps {
    /** Thickness of the corrugated board. */
    board: number;

    /** Reach of each side flap over the top from its wall. */
    minorReach: number;
  }

  /** Box dimensions, load and the optional supported side handles. */
  export interface IParams
    extends Record<"width" | "height" | "depth" | "mass", number> {
    location: IAutoMovieCompilerLocation;

    /**
     * Adds the four hinged top flaps, which make the carton hollow and close its
     * top at its height. Absent, the carton is one solid with no flaps.
     */
    flaps?: IFlaps;
    /** Scene model id. Uses `box` when omitted. */
    id?: string;

    /**
     * Added contents, kilograms. Absent, the carton is empty and publishes no
     * load.
     */
    load?: number;

    /**
     * The payload the carton's maker rates it for, kilograms. A heavier `load` is
     * refused. Absent, nothing limits the load.
     */
    rating?: number;

    /**
     * Add a round 36 mm-diameter handle supported by two mounts on each side.
     * The grip is centred along 220 mm of the bar. The default is false and
     * preserves the side-wall contacts.
     */
    sideHandles?: boolean;
  }
}
