import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareDumbbellPart } from "../../internal/gym-parts/declareDumbbellPart";
import { DUMBBELL_UNITS } from "../../internal/load-models/DUMBBELL_UNITS";
import { LOAD_COLORS } from "../../internal/load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../../internal/load-models/LOAD_DRESSES";
import { createDumbbellArchetype } from "../../internal/load-models/createDumbbellArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A dumbbell: a short handle between two weights, for one hand. */
export namespace AutoMovieArchetypeDumbbell {
  /**
   * A dumbbell: a short handle with a steel head at each end, held in one hand.
   *
   * It lies along `X` with the handle's middle at the origin. Each head is a
   * solid steel cylinder as thick as its own radius times `squat`, sized so the
   * two heads and the handle weigh the dumbbell's mass, so a heavier one is
   * larger. `grip` is the handle, taken from the `-Z` side.
   *
   * Use `detail: "high"` for a knurled, swelling handle between two collars and
   * heads with cut edges.
   *
   * @param params The handle, the mass and the heads' proportion.
   * @param seed Optional declaration seed.
   * @returns A dumbbell declaration.
   */
  export function create(
    params: AutoMovieArchetypeDumbbell.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDumbbell.Affordance,
    AutoMovieArchetypeDumbbell.Dimension
  > {
    const { detail, ...dumbbell } = params;
    return dressModel(
      createDumbbellArchetype(dumbbell, seed),
      detail,
      LOAD_DRESSES.dumbbell,
    );
  }

  /**
   * The affordance ids: `grip`, the handle between the heads, taken from the
   * `-Z` side.
   */
  export type Affordance = "grip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `handle`: the handle's length between the heads.
   * - `diameter`: the handle's thickness.
   * - `mass`: kilograms.
   * - `squat`: head thickness divided by head radius.
   */
  export type Dimension = "handle" | "diameter" | "mass" | "squat";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = DUMBBELL_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `handle`, `heads`: each its own.
   */
  export type Colored = "handle" | "heads";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = LOAD_COLORS.dumbbell;

  /** The parameters: the measured handle, mass and head proportions. */
  export interface IParams
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `dumbbell` when absent. */
    id?: string;
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    handle: 0.13,
    diameter: 0.03,
    squat: 0.8,
    mass: 8,
  } as const;

  /** A dumbbell that is one part, metres and kilograms. */
  export interface IPartParams {
    /** Length of the handle between the heads. */
    readonly handle?: PartMeasure;

    /** Thickness of the handle. */
    readonly diameter?: PartMeasure;

    /** Across a head, which its weight does not set; that of 8 kg in steel when absent. */
    readonly headDiameter?: PartMeasure;

    /** Thickness of a head along the handle. */
    readonly headWidth?: PartMeasure;

    /** The whole dumbbell, of which the steel handle takes its own weight. */
    readonly massKg?: PartMeasure;

    /** Matter of the heads; `steel` when absent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a dumbbell as one part along `X` that lies on the floor on its heads, `base` under
   * the middle of its handle.
   *
   * `grip` is the handle, taken from the `-Z` side.
   *
   * @param params The handle, the heads and the weight; those of 8 kg when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareDumbbellPart(params);
  }
}
