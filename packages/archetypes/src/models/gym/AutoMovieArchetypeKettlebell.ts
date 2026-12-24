import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { KETTLEBELL_BANDS } from "../../internal/load-models/KETTLEBELL_BANDS";
import { KETTLEBELL_UNITS } from "../../internal/load-models/KETTLEBELL_UNITS";
import { createKettlebellArchetype } from "../../internal/load-models/createKettlebellArchetype";

/** A kettlebell: a cast weight with a loop handle on its top. */
export namespace AutoMovieArchetypeKettlebell {
  /**
   * A kettlebell: a round body with a handle looped over its top, held in one
   * hand or both.
   *
   * It stands on the floor at the origin, the body a ball whose lowest point is
   * the origin, on a flat foot when a `base` is given, the handle a level bar
   * along `X` at the top joined to the body by two uprights. Its height, handle
   * and mass are those of the 16 kg Eleiko 3085430 bell where the author states
   * none. One hand takes `grip`; two hands take `gripLeft` and `gripRight`, side
   * by side on the bar, or `hornLeft` and `hornRight`.
   *
   * @param params The body, the window and any other size the author fixes.
   * @param seed Selects any free catalogue dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeKettlebell.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKettlebell.Affordance,
    AutoMovieArchetypeKettlebell.Dimension
  > {
    return createKettlebellArchetype(params, seed);
  }

  /**
   * The kinds of kettlebell: `competition`, a competition bell of one size for
   * every mass.
   */
  export type Kind = "competition";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({ competition: true });

  /**
   * The affordance ids. The left one of a pair lies on `+X`, as on the barbell.
   *
   * - `grip`: the whole of the handle's level bar, taken from above by one hand.
   * - `gripLeft`, `gripRight`: each half of that bar, for two hands on it at
   *   once. A hand broader than half the `window` overlaps the other.
   * - `hornLeft`, `hornRight`: the bare part of each upright between the bar and
   *   the body, taken from its outer side.
   */
  export type Affordance = "grip" | "gripLeft" | "gripRight" | "hornLeft" | "hornRight";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: from the floor to the handle's top.
   * - `diameter`: the body's.
   * - `handleDiameter`: the handle's thickness.
   * - `window`: clear between the two uprights.
   * - `base`: across the flat foot it stands on.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "diameter" | "handleDiameter" | "mass" | "window" | "base";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = KETTLEBELL_UNITS;

  /** The parameters: the measured body and handle, and any size in place of the published. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    /** Measured body diameter and clear span between horns in metres. */
    diameter: number;
    window: number;
    /** Which kettlebell. There is one kind, so nothing depends on it. */
    kind?: Kind;

    /** The model's id, unique in a scene; `kettlebell` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = KETTLEBELL_BANDS;
}
