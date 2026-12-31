import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareSculptingStandPart } from "../../../internal/household-parts/declareSculptingStandPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { SCULPTING_STAND_COLORS } from "../../../internal/sculpting-stand/SCULPTING_STAND_COLORS";
import { SCULPTING_STAND_REFERENCE } from "../../../internal/sculpting-stand/SCULPTING_STAND_REFERENCE";
import { SCULPTING_STAND_UNITS } from "../../../internal/sculpting-stand/SCULPTING_STAND_UNITS";
import { createSculptingStandArchetype } from "../../../internal/sculpting-stand/createSculptingStandArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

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
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSculptingStand.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSculptingStand.Affordance,
    AutoMovieArchetypeSculptingStand.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createSculptingStandArchetype(physical, seed),
      detail,
      FITTING_DETAILS.sculptingStand,
    );
  }

  /**
   * Places and controls:
   *
   * - `turn`: the disc's turn about `+Y`, without limit.
   * - `top`: the disc's upper face, where the work stands. It rides `turn`.
   * - `edge`: the disc's edge on its `+Z` side, pinched to turn it. It rides
   *   `turn`.
   */
  export type Affordance = "turn" | "top" | "edge";

  /**
   * The measurements, metres except `mass` in kilograms: `height` of the disc's
   * top above the floor, the disc's, the column's and the base's sizes, the
   * `rimLength` of the disc's edge that the turning fingers take, and the
   * `mass` of the whole stand. Left out, `rimLength` is an estimated share of
   * the disc.
   */
  export type Dimension =
    | "height"
    | "discDiameter"
    | "discThickness"
    | "columnDiameter"
    | "baseDiameter"
    | "baseThickness"
    | "rimLength"
    | "mass";

  /** The measurements; only `rimLength` may be left out. */
  export interface IMeasures
    extends Readonly<Record<Exclude<Dimension, "rimLength">, number>> {
    readonly rimLength?: number;
  }

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends IMeasures, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `sculptingStand`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What of the stand has a colour of its own. */
  export type Colored = keyof typeof SCULPTING_STAND_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = SCULPTING_STAND_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SCULPTING_STAND_UNITS;

  /**
   * One layout to work at standing. Its sizes are estimates that an author can
   * state over. Pass it, or your own values, to {@link create}.
   */
  export const REFERENCE: IMeasures = SCULPTING_STAND_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes and mass of a sculptor's stand. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, the stand of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /**
   * Declare a sculptor's stand upright on the origin.
   *
   * `turn` turns the wooden disc without limit, with `top`, on which the work stands, and
   * `edge` on its `+Z` side.
   *
   * @param params What differs from {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSculptingStandPart(params, REFERENCE);
  }
}
