import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareKettlebellPart } from "../../internal/gym-parts/declareKettlebellPart";
import { KETTLEBELL_UNITS } from "../../internal/load-models/KETTLEBELL_UNITS";
import { LOAD_COLORS } from "../../internal/load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../../internal/load-models/LOAD_DRESSES";
import { createKettlebellArchetype } from "../../internal/load-models/createKettlebellArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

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
   * none. One hand takes `grip`; two hands take `leftGrip` and `rightGrip`, side
   * by side on the bar, or `leftHornGrip` and `rightHornGrip`.
   *
   * Use `detail: "high"` for the flat, raised faces on the front and back of the bell.
   *
   * @param params The body, the window and any other size the author fixes.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeKettlebell.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKettlebell.Affordance,
    AutoMovieArchetypeKettlebell.Dimension
  > {
    const { detail, ...bell } = params;
    return dressModel(
      createKettlebellArchetype(bell, seed),
      detail,
      LOAD_DRESSES.kettlebell,
    );
  }

  /**
   * The affordance ids. The left one of a pair lies on `+X`, as on the barbell.
   *
   * - `grip`: the whole of the handle's level bar, taken from above by one hand.
   * - `leftGrip`, `rightGrip`: each half of that bar, for two hands on it at
   *   once. A hand broader than half the `window` overlaps the other.
   * - `leftHornGrip`, `rightHornGrip`: the bare part of each upright between the bar and
   *   the body, taken from its outer side.
   */
  export type Affordance = "grip" | "leftGrip" | "rightGrip" | "leftHornGrip" | "rightHornGrip";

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

  /**
   * The parts that have a color of their own:
   *
   * - `body`: the bell and its foot.
   * - `handle`: the handle and its horns.
   */
  export type Colored = "body" | "handle";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = LOAD_COLORS.kettlebell;

  /** The parameters: the measured body and handle, and any size in place of the published. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Measured body diameter and clear span between horns in metres. */
    diameter: number;
    window: number;

    /** The model's id, unique in a scene; `kettlebell` when absent. */
    id?: string;
  }

  /** Every size is stated or the reference bell's, so no dimension has a band. */
  export const BANDS = {} as const;

  /** Reference measurements in metres. */
  export const REFERENCE = {
    diameter: 0.21,
    window: 0.12,
    base: 0.11,
  } as const;

  /** A kettlebell that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Readonly<
        Partial<
          Record<"height" | "diameter" | "handleDiameter" | "window", PartMeasure>
        >
      > {
    /** Across the flat foot; `false` leaves a ball that rolls. */
    readonly base?: PartMeasure | false;

    /** The whole bell, kilograms. */
    readonly massKg?: PartMeasure;

    /** Matter of the bell and its handle; `steel` when absent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a kettlebell as one part that stands on the floor at `base`, its handle along `X`.
   *
   * The sites are those of the bell that {@link create} makes, each on the axis of its bar.
   *
   * @param params The sizes and the weight; those of the 16 kg bell when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareKettlebellPart(params);
  }
}
