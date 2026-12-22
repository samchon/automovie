import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { FLOWER_BANDS } from "../../internal/plant-geometry/FLOWER_BANDS";
import { FLOWER_UNITS } from "../../internal/plant-geometry/FLOWER_UNITS";
import { createFlower } from "../../internal/plant-geometry/createFlower";

/** An oxeye daisy whose stem bends in the wind. */
export namespace AutoMovieArchetypeFlower {
  /**
   * Declares an oxeye daisy (Leucanthemum vulgare) rooted at the origin.
   *
   * One stem rises to a bloom of white rays round a yellow disc, tilted 45
   * degrees toward `+Z`, over three leaves at its foot. Yaw the plant so that
   * the shot's mean wind runs along its `Z`, the way the stem bends.
   *
   * @param params The live shoot's mass, and any dimension to fix.
   * @param seed Draws the dimensions left out.
   */
  export function create(
    params: AutoMovieArchetypeFlower.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFlower.Affordance,
    AutoMovieArchetypeFlower.Dimension
  > {
    return createFlower(params, seed);
  }

  /**
   * The stem's hinge at the ground, carrying the stem and the bloom but not the
   * leaves.
   *
   * Its `+X` runs up the stem and its `+Y`, the axis, lies level along X.
   * Positive travel leans the stem toward `+Z`, up to 90 degrees either way.
   */
  export type Affordance = "stem";

  /**
   * The flower's dimensions.
   *
   * - `height`: from the ground to the upper edge of the bloom's back.
   * - `bloom`: the bloom's diameter.
   * - `leaf`: a leaf's length.
   * - `mass`: the live shoot.
   * - `radius`, `tilt`, `incline`, `rise`: the bloom's radius, its lean from
   *   level and from upright, and the height it adds over the stem. The author
   *   states none of them.
   */
  export type Dimension =
    | "height"
    | "bloom"
    | "leaf"
    | "mass"
    | "radius"
    | "tilt"
    | "incline"
    | "rise";

  /** The live shoot's mass, and any drawn dimension to fix. */
  export interface IParams
    extends Partial<
      Record<
        Exclude<Dimension, "radius" | "tilt" | "incline" | "rise">,
        number
      >
    > {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Mass of the live shoot, kilograms. */
    mass: number;

    /** Unique in a scene; `flower` when absent. */
    id?: string;
  }

  /** Unit of every dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = FLOWER_UNITS;

  /** The oxeye daisy's published bands, with their sources. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    FLOWER_BANDS;
}
