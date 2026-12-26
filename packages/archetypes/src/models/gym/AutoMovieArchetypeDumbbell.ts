import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { DUMBBELL_UNITS } from "../../internal/load-models/DUMBBELL_UNITS";
import { createDumbbellArchetype } from "../../internal/load-models/createDumbbellArchetype";
import { LOAD_COLORS } from "../../internal/load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../../internal/load-models/LOAD_DRESSES";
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
    return dressModel(createDumbbellArchetype(dumbbell, seed), detail, LOAD_DRESSES.dumbbell, () => [
      { part: "head-left", form: { type: "truncate", share: 0.12 } },
      { part: "head-right", form: { type: "truncate", share: 0.12 } },
    ]);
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
  export interface IParams extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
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
}
