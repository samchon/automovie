import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareCellFrontPartParams } from "../../../internal/architecture-parts/IDeclareCellFrontPartParams";
import { declareCellFrontPart } from "../../../internal/architecture-parts/declareCellFrontPart";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { CELL_FRONT_BANDS } from "../../../internal/mounted-fixtures/CELL_FRONT_BANDS";
import { CELL_FRONT_UNITS } from "../../../internal/mounted-fixtures/CELL_FRONT_UNITS";
import { createCellFrontArchetype } from "../../../internal/mounted-fixtures/createCellFrontArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

/** Declares the barred front of a prison cell, as wide as the cell. */
export namespace AutoMovieArchetypeCellFront {
  /**
   * A prison cell's barred front across the cell's width: upright round bars at
   * the maker's centres from the floor to the cell's ceiling, braced by
   * horizontal flat bars at the maker's spacing.
   *
   * The width is the cell's, a site dimension as a wall's run is, so the author
   * gives it; the bars are as many as fit inside it at their centres, centred on
   * it, so no gap is wider than the centres allow. The other sizes are the read
   * rules' and maker's, or the author's own as a `specimen`.
   * `AutoMovieArchetypeCellFront.REFERENCE` is the narrowest front the read
   * code admits, for a caller that needs one without a cell.
   *
   * The grille stands in the `XY` plane on the floor, centred on the origin,
   * the cell behind it toward `-Z`. `bar1` to `barN` are the upright bars from
   * `-X`, each a bar along `+Y` a hand grips through the gaps.
   *
   * @param params The cell's width and any dimension the author fixes.
   * @param seed Draws each dimension left free inside its band. Without a seed
   *   a free dimension is reported.
   * @returns The admitted model or findings about the authored inputs.
   */
  export function create(
    params: AutoMovieArchetypeCellFront.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCellFront.Affordance,
    AutoMovieArchetypeCellFront.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createCellFrontArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.cellFront,
    );
  }

  /**
   * The affordance ids `bar1` to `barN`: the upright round bars counted from
   * `-X`, `spacing` apart and centred on the front. Each is a bar a hand grips
   * through the gaps in a power grip round its `diameter`, over its whole
   * `height` from the floor to the ceiling. Each frame sits on the bar's axis
   * halfway up, with `+X` up the bar and `+Y` along `+Z`, out of the cell; any
   * turn about the bar is the same grasp.
   */
  export type Affordance = `bar${number}`;

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`: the cell's width the front closes.
   * - `height`: the grille from the floor.
   * - `diameter`: a bar's round section.
   * - `spacing`: from one bar's centre to the next.
   * - `brace`: from one horizontal flat bar to the next, the first one spacing
   *   up.
   * - `flat`: a flat bar's thickness; `flatWidth`: its width across the grille,
   *   0.05 when absent.
   * - `mass`: kilograms per bar with its share of the flat bars.
   */
  export type Dimension =
    | "width"
    | "height"
    | "diameter"
    | "spacing"
    | "brace"
    | "flat"
    | "flatWidth"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CELL_FRONT_UNITS;

  /**
   * Where the grille takes its sizes from: `published` is the read rules' and
   * maker's figures and `specimen` the author's own.
   */
  export type Source = "published" | "specimen";

  /**
   * The parameters: the cell's width, and any free dimension the author states.
   * A published front reports other sizes than the read ones.
   */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /**
     * The cell's width the front closes, metres, a site dimension: the bars are
     * as many as fit inside it.
     */
    width: number;

    /** Whose sizes the grille has, `published` when absent. */
    source?: Source;

    /** The model's id, unique in a scene; `cellFront` when absent. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<"bars", string>>>;
  }

  /**
   * The narrowest front the read code admits, for a caller that needs one
   * without a cell: the cell's door alone, 20 Ill. Adm. Code 720.160(b)(3)(A),
   * the door "a minimum of 6'8" high and 2'4" wide"
   * (https://www.law.cornell.edu/regulations/illinois/Ill-Admin-Code-tit-20-SS-720.160).
   */
  export const REFERENCE: Readonly<Omit<IParams, "location">> = {
    width: 2 * AutoMovieArchetypeUnits.FOOT + 4 * AutoMovieArchetypeUnits.INCH,
    mass: 7.5,
  };

  /** The published figure of each free dimension. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelValue>>
  > = CELL_FRONT_BANDS;

  /** Parameters for declaring a prison cell front as a reusable part. */
  export type IPartParams = IDeclareCellFrontPartParams;

  /**
   * Declare a barred prison cell front as a composable part with `bar1..barN`
   * round grip sites and horizontal braces. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for chamfered bars and flat braces.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareCellFrontPart(params);
  }
}
