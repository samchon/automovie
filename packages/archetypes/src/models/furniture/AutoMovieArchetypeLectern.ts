import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { LECTERN_BANDS } from "../../internal/table-geometry/LECTERN_BANDS";
import { LECTERN_UNITS } from "../../internal/table-geometry/LECTERN_UNITS";
import { createLecternArchetype } from "../../internal/table-geometry/createLecternArchetype";

/**
 * Constructs a floor lectern with a sloped reading plane and lower-edge
 * contact.
 */
export namespace AutoMovieArchetypeLectern {
  /**
   * Build a wooden lectern centred at the floor origin.
   *
   * The speaker stands on the `+Z` side. The 23 by 15.75 inch reading surface
   * slopes 15 degrees down toward that side. The surface's rear edge is 46 inches
   * above the floor.
   *
   * @param params Optional object ID and finite fixed values in the bands. The ID
   *   defaults to `lectern`.
   * @param seed Numeric seed for omitted settings. Without it, the mass defaults
   *   to 22.5 kilograms.
   * @returns The admitted model or independent authored input findings.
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
   * Names `top` on the reading plane and `front` along its lower X edge. Both
   * share the reading plane's upward normal.
   */
  export type Affordance = "top" | "front";

  /**
   * Surface width across X and depth along the slope, in metres. `height` gives
   * the rear edge above the floor. `slope` is in degrees and `mass` is in
   * kilograms.
   */
  export type Dimension = "width" | "depth" | "height" | "slope" | "mass";

  /**
   * Uses metres for geometry, degrees for the reading slope and kilograms for
   * body mass.
   */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LECTERN_UNITS;

  /**
   * Source location, required mass, optional scene object ID and fixed values
   * from the Safco lectern's applicable bands.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Empty lectern mass, kilograms. */
    mass: number;

    /** Scene object ID, defaulting to `lectern`. */
    id?: string;
  }

  /** Fixed published reading width, depth, rear height and slope. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    LECTERN_BANDS;
}
