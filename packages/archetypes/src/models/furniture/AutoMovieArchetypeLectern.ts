import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { LECTERN_BANDS } from "../../internal/table-geometry/LECTERN_BANDS";
import { LECTERN_UNITS } from "../../internal/table-geometry/LECTERN_UNITS";
import { createLecternArchetype } from "../../internal/table-geometry/createLecternArchetype";

/** A wooden floor lectern with a sloped reading surface. */
export namespace AutoMovieArchetypeLectern {
  /**
   * Declares a wooden lectern standing on the floor at the origin.
   *
   * The speaker stands on the `+Z` side, and the 23 by 15.75 inch reading
   * surface slopes 15 degrees down toward them from its rear edge 46 inches
   * above the floor.
   *
   * @param params The lectern's mass, which has no default.
   * @param seed Decides nothing here, since every size is one published figure.
   */
  export function create(
    params: AutoMovieArchetypeLectern.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLectern.Affordance,
    AutoMovieArchetypeLectern.Dimension
  > {
    return createLecternArchetype(params, seed);
  }

  /**
   * What touches the lectern, both facing out of the sloped reading surface.
   *
   * - `top`: the whole reading surface.
   * - `front`: its lower edge, on the speaker's side.
   */
  export type Affordance = "top" | "front";

  /**
   * The lectern's dimensions.
   *
   * - `width`: the reading surface across X.
   * - `depth`: the reading surface along its slope.
   * - `height`: its rear edge above the floor.
   * - `slope`: its fall toward the speaker from level.
   * - `pitch`: its fall from upright, which follows from `slope`.
   * - `rise`, `run`: its height and depth seen from the side, which follow from
   *   `depth` and `slope`.
   * - `mass`: the empty lectern.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "height"
    | "slope"
    | "pitch"
    | "rise"
    | "run"
    | "mass";

  /** Unit of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LECTERN_UNITS;

  /** The lectern's mass beside sizes that only restate the published ones. */
  export interface IParams
    extends Partial<Record<Exclude<Dimension, "pitch" | "rise" | "run">, number>> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Mass of the empty lectern, kilograms. */
    mass: number;

    /** Unique in a scene; `lectern` when absent. */
    id?: string;
  }

  /** The published reading width, depth, rear height and slope. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    LECTERN_BANDS;
}
