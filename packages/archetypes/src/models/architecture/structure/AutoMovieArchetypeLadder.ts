import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareLadderPartParams } from "../../../internal/architecture-parts/IDeclareLadderPartParams";
import { declareLadderPart } from "../../../internal/architecture-parts/declareLadderPart";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { LADDER_BANDS } from "../../../internal/building-access/LADDER_BANDS";
import { LADDER_LEANS } from "../../../internal/building-access/LADDER_LEANS";
import { LADDER_UNITS } from "../../../internal/building-access/LADDER_UNITS";
import { createLadderArchetype } from "../../../internal/building-access/createLadderArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Creates upright or leaning ladders with numbered rung and rail grips. */
export namespace AutoMovieArchetypeLadder {
  /**
   * Creates an aluminium ladder with the feet at floor height and rung grips
   * facing the climber's approach from `+Z`.
   *
   * A `fixed` ladder rises vertically. A `leaning` ladder sets its foot a
   * quarter of its working length from the wall toward `-Z` per 29 CFR
   * 1926.1053(b)(5)(i). `lean` states another share. Numbered rungs start one
   * spacing above the feet, and the two rails extend one spacing beyond the final
   * rung.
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
    const { detail, ...own } = params;
    return dressModel(
      createLadderArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.ladder,
    );
  }

  /** `fixed` selects vertical rails. `leaning` tilts the rails toward `-Z`. */
  export type Kind = "fixed" | "leaning";

  /** Accepted ladder kinds in the order `fixed`, `leaning`. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    fixed: true,
    leaning: true,
  });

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
   * `lean` is the horizontal setback divided by working length.
   *
   * OSHA 1910.23(b)(4) asks for a clear width of 16 in (0.41 m) on a fixed ladder
   * and 11.5 in (0.29 m) on a portable one. An author may state another.
   */
  export type Dimension =
    | "rungs"
    | "spacing"
    | "width"
    | "rungDiameter"
    | "lean"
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
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    width: number;
    mass: number;
    rungDiameter: number;

    /** Required choice of upright `fixed` or tilted `leaning` geometry. */
    kind: Kind;

    /**
     * Number of rungs.
     *
     * @minimum 1
     * @multipleOf 1
     */
    rungs: number;

    /**
     * How far the foot stands from the wall, a share of the working length; the
     * kind's in {@link LEANS} when absent.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    lean?: number;

    /** Scene-unique model ID. Defaults to `ladder`. */
    id?: string;

    /** Colour of the ladder, as `#rrggbb`. */
    color?: string;
  }

  /** How far the foot of each kind stands from the wall, a share of the working length. */
  export const LEANS: Readonly<Record<Kind, number>> = LADDER_LEANS;

  /**
   * The published rung spacing of each ladder kind.
   *
   * Supply the rung count, clear width, rung diameter and mass per rung.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<"spacing", IAutoMovieModelBand>>>
  > = LADDER_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    fixed: { rungs: 8, width: 0.41, rungDiameter: 0.03, mass: 1.5 },
    leaning: { rungs: 8, width: 0.35, rungDiameter: 0.03, mass: 1 },
  } as const;

  /** Parameters for declaring a fixed or leaning ladder as a reusable part. */
  export type IPartParams = IDeclareLadderPartParams;

  /**
   * Declare a fixed or leaning ladder as a composable part with numbered rung
   * grips and side rails. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for ribbed rungs and tubular rails.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareLadderPart(params);
  }
}
