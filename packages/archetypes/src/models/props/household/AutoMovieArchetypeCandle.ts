import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareCandlePart } from "../../../internal/household-parts/declareCandlePart";
import { HOME_LIGHT_DRESSES } from "../../../internal/practical-lighting/HOME_LIGHT_DRESSES";
import { LIGHT_COLORS } from "../../../internal/practical-lighting/LIGHT_COLORS";
import { createCandleArchetype } from "../../../internal/practical-lighting/createCandleArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";

/** Declares an upright candle with a precision hold and a wick socket. */
export namespace AutoMovieArchetypeCandle {
  /**
   * Declare a cylindrical candle with its base at Y zero and wick toward `+Y`.
   *
   * The round `grip` lies halfway up the candle and faces `-Z`. The upward
   * `light` socket sits at the wick's end.
   *
   * @param params Source location, optional scene ID and authored length,
   *   diameter and mass. The ID defaults to `light`.
   * @param seed Compiler seed for unresolved measurements.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeCandle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCandle.Affordance,
    AutoMovieArchetypeCandle.Dimension
  > {
    return dressModel(
      createCandleArchetype(params, seed),
      detail,
      HOME_LIGHT_DRESSES.candle,
    );
  }

  /** Dimensions resolved in the shared practical-light draw. */
  export type Dimension = AutoMovieArchetypeLight.Dimension;

  /** Round precision `grip` on the taper and upward `light` at wick height. */
  export type Affordance = "grip" | "light";

  /**
   * Source location, optional scene ID, authored taper length and diameter in
   * metres, and mass in kilograms.
   */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `light`. */
    id?: string;

    /** Overall height with the wick in metres. */
    length: number;

    /** Diameter of the wax in metres. */
    diameter: number;

    /** Length of the wick above the wax in metres; 0.006 when absent. */
    wick?: number;

    /** Diameter of the wick in metres; 0.002 when absent. */
    wire?: number;

    /** Total candle mass in kilograms. */
    mass: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The parts that have a color of their own. */
  export type Colored = "wax" | "wick";

  /** A candle's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = LIGHT_COLORS.candle;

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured candle.
   */
  export const REFERENCE: Readonly<
    Pick<IParams, "length" | "diameter" | "mass">
  > = {
    length: 0.255,
    diameter: 0.022,
    mass: 0.0645,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes and mass of a candle. */
  export interface IPartParams {
    /** Overall height with the wick, metres. */
    readonly length?: PartMeasure;

    /** Diameter of the wax, metres. */
    readonly diameter?: PartMeasure;

    /** Length of the wick above the wax, metres; an estimated 0.006 when absent. */
    readonly wick?: PartMeasure;

    /** Diameter of the wick, metres; an estimated 0.002 when absent. */
    readonly wire?: PartMeasure;

    /** Mass, kilograms. Absent, the {@link REFERENCE} has its own and any other candle weighs by its wax. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a candle standing on the origin.
   *
   * It has `grip` round the wax and `light` at the end of the wick.
   *
   * @param params What differs from the reference.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCandlePart(params, REFERENCE);
  }
}
