import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { LADDER_BANDS } from "../../../internal/building-access/LADDER_BANDS";
import { LADDER_RUNGS } from "../../../internal/building-access/LADDER_RUNGS";
import { LADDER_UNITS } from "../../../internal/building-access/LADDER_UNITS";
import { createLadderArchetype } from "../../../internal/building-access/createLadderArchetype";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";

/** Creates upright or leaning ladders with numbered rung and rail grips. */
export namespace AutoMovieArchetypeLadder {
  /**
   * Creates an aluminium ladder with the feet at floor height and rung grips
   * facing the climber's approach from `+Z`.
   *
   * A `fixed` ladder rises vertically. A `leaning` ladder sets its foot a
   * quarter of its working length from the wall toward `-Z` per 29 CFR
   * 1926.1053(b)(5)(i). Numbered rungs start one spacing above the feet, and
   * the two rails extend one spacing beyond the final rung.
   *
   * @param params Required kind, rung count, clear width, rung diameter and mass
   *   per rung, and optional ID and spacing.
   * @param seed Compiler seed for free measurements and options. Supply all
   *   free inputs when no enclosing seed is available.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeLadder.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLadder.Affordance,
    AutoMovieArchetypeLadder.Dimension
  > {
    return createLadderArchetype(params, seed);
  }

  /** `fixed` selects vertical rails. `leaning` tilts the rails toward `-Z`. */
  export type Kind = "fixed" | "leaning";

  /** Accepted ladder kinds in the order `fixed`, `leaning`. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({ fixed: true, leaning: true });

  /** Maximum number of rungs per ladder, 30. The minimum is 2. */
  export const RUNGS: number = LADDER_RUNGS;

  /**
   * Names round power-grip contacts for climbing.
   *
   * `rung1` through `rung<rungs>` run across the ladder along `+X` and each
   * targets its own drawn cylinder. `leftRail` at `+X` and `rightRail` at `-X`
   * run uphill along their rail axes.
   */
  export type Affordance = `rung${number}` | "leftRail" | "rightRail";

  /**
   * Measurements of rung spacing, grips and weight.
   *
   * `spacing` is rung separation along the ladder, `width` the clear distance
   * between the rails, and `rungDiameter` the diameter shared by rungs and
   * rails, all in metres. `mass` is kilograms per rung and `rungs` counts them.
   *
   * OSHA 1910.23(b)(4) asks for a clear width of 16 in (0.41 m) on a fixed ladder
   * and 11.5 in (0.29 m) on a portable one. An author may state another.
   */
  export type Dimension =
    | "rungs"
    | "spacing"
    | "width"
    | "rungDiameter"
    | "mass";

  /**
   * A count for `rungs`, metres for rung lengths, and kilograms per rung for
   * `mass`.
   */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = LADDER_UNITS;

  /**
   * Selects the ladder kind, required rung count, clear width, rung diameter and
   * mass per rung, and optionally fixes ID and spacing.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    readonly location: IAutoMovieCompilerLocation;
    width: number;
    mass: number;
    rungDiameter: number;

    /** Required choice of upright `fixed` or tilted `leaning` geometry. */
    kind: Kind;

    /**
     * Integer rung count from 2 through 30.
     *
     * @minimum 2
     * @maximum 30
     * @multipleOf 1
     */
    rungs: number;

    /** Scene-unique model ID. Defaults to `ladder`. */
    id?: string;

    /** Colour of the ladder, as `#rrggbb`. */
    color?: string;
  }

  /**
   * Inclusive bands for each ladder kind.
   *
   * Supply the clear width, rung diameter and mass per rung.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<"spacing" | "rungs", IAutoMovieModelBand>>>
  > = LADDER_BANDS;
}
