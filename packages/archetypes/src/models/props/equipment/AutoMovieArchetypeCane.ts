import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareCanePart } from "../../../internal/aid-parts/declareCanePart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CANE_BANDS } from "../../../internal/mobility-aid-geometry/CANE_BANDS";
import { CANE_COLORS } from "../../../internal/mobility-aid-geometry/CANE_COLORS";
import type { IMobilityAidInputs } from "../../../internal/mobility-aid-geometry/IMobilityAidInputs";
import { MOBILITY_AID_DRESSES } from "../../../internal/mobility-aid-geometry/MOBILITY_AID_DRESSES";
import { MOBILITY_AID_UNITS } from "../../../internal/mobility-aid-geometry/MOBILITY_AID_UNITS";
import { createCaneArchetype } from "../../../internal/mobility-aid-geometry/createCaneArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a walking cane with an offset handle. */
export namespace AutoMovieArchetypeCane {
  /**
   * An offset walking cane with a handle over its shaft and a downward floor
   * tip. Use `detail: "high"` to show its ferrule, the lock of its height and the
   * moulded grip.
   *
   * @param params Source, model selection and measurements in metres and kilograms.
   * @param seed Stream for open choices and adjustable heights.
   * @returns A model declaration with support and handle sites.
   */
  export function create(
    params: AutoMovieArchetypeCane.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCane.Affordance,
    AutoMovieArchetypeCane.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createCaneArchetype(own, seed),
      detail,
      MOBILITY_AID_DRESSES.cane,
    );
  }

  /**
   * The cane as a composable part, at the sizes of {@link REFERENCE} and the middle of
   * {@link BANDS} where the author states no other.
   *
   * It stands as {@link create} stands it and has the same places. The reference mass holds
   * for the reference sizes, and any other cane weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCanePart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the published cane, metres. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<"height" | "diameter" | "handleLength" | "handleDiameter", PartMeasure>
      >
    > {
    /** Wall of the shaft's tube; an estimate when absent. */
    readonly tubeWall?: PartMeasure;

    /**
     * An inline or registered handle, optionally bound as a use, with a site `grip`.
     * Its port `base` meets the back of the shaft head with `+Y` forward.
     * The shaft retains its reference socket 16 mm below the nominal height.
     * Both stock handle dimensions are inactive. The supplied grip defines its own contact.
     */
    readonly handle?: IAutoMoviePartUse["part"] | IAutoMoviePartUse;

    /** Mass of the whole cane, kilograms. */
    readonly kg?: number;
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = IMobilityAidInputs.Dimension;

  /**
   * The affordance ids. The cane stands on its tip with the shaft up `+Y` and
   * its offset handle reaching toward `+Z`:
   *
   * - `grip`: the handle across the shaft's top at the cane's `height`, a handle
   *   one hand holds in a power grip round the handle's `handleDiameter`. Its frame
   *   sits at the handle's middle with `+Y` up and `+X` along `+Z`; any turn
   *   about it is the same grasp.
   * - `tip`: the floor tip under the model's origin, a surface whose `+Y` points
   *   down onto the floor and whose `+X` runs along `+X`.
   */
  export type Affordance = "grip" | "tip";

  /** What has a color of its own: the `shaft` and the `handle`. */
  export type Colored = "shaft" | "handle";

  /** The authored colors of a cane whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = CANE_COLORS;

  /** One maker's cane, or an author's own by `sizes`. */
  export type IParams = IPublishedParams | ISpecimenParams;

  /** What both canes take from the author. */
  export interface IHandleParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    handleLength: number;
    handleDiameter: number;
    mass: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The published cane, of its maker's shaft, at one height. */
  export interface IPublishedParams extends IHandleParams {
    sizes?: "published";
    height?: number;
  }

  /** A cane of the author's height and shaft. */
  export interface ISpecimenParams extends IHandleParams {
    sizes: "specimen";
    height: number;

    /** The shaft's diameter. */
    diameter: number;
  }

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MOBILITY_AID_UNITS;

  /** The published cane's height range and shaft. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    CANE_BANDS;

  /**
   * Reference handle and mass measurements for a walking cane at its published
   * height and shaft when no specimen is measured: 130 mm handle length, 32 mm
   * handle diameter and 0.39 kg mass. Pass them explicitly to `create`; they
   * remain required inputs, not defaults.
   */
  export const REFERENCE: Readonly<
    Pick<IHandleParams, "handleLength" | "handleDiameter" | "mass">
  > = {
    handleDiameter: 0.032,
    handleLength: 0.13,
    mass: 0.39,
  };
}
