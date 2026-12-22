import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SCULPTING_STAND_REFERENCE } from "../../../internal/sculpting-stand/SCULPTING_STAND_REFERENCE";
import { SCULPTING_STAND_UNITS } from "../../../internal/sculpting-stand/SCULPTING_STAND_UNITS";
import { createSculptingStandArchetype } from "../../../internal/sculpting-stand/createSculptingStandArchetype";

/** Declares a sculptor's stand with a turning disc. */
export namespace AutoMovieArchetypeSculptingStand {
  /**
   * Declare a stand for sculpting: a disc that turns freely on a column over a
   * round base.
   *
   * The stand's axis runs along `+Y` through the origin on the floor. Set the
   * work on `top`; it stands there apart, so turning the disc takes it along
   * only where the scene lets it ride.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSculptingStand.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSculptingStand.Affordance,
    AutoMovieArchetypeSculptingStand.Dimension
  > {
    return createSculptingStandArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `turn`: the disc's turn about `+Y`, without limit.
   * - `top`: the disc's upper face, where the work stands. It rides `turn`.
   * - `rim`: the disc's edge on its `+Z` side, pinched to turn it. It rides
   *   `turn`.
   */
  export type Affordance = "turn" | "top" | "rim";

  /**
   * The measurements, metres except `mass` in kilograms: `height` of the disc's
   * top above the floor, the disc's, the column's and the base's sizes, and the
   * `mass` of the whole stand.
   */
  export type Dimension =
    | "height"
    | "discDiameter"
    | "discThickness"
    | "columnDiameter"
    | "baseDiameter"
    | "baseThickness"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `sculptingStand`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SCULPTING_STAND_UNITS;

  /**
   * One authored layout to work at standing. No stand was measured. Pass it, or
   * your own values, to {@link create}.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    SCULPTING_STAND_REFERENCE;
}
