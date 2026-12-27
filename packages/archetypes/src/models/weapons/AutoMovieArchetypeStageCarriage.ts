import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareCarriageWheelPart } from "../../internal/part-templates/declareCarriageWheelPart";
import { declareStageCarriagePart } from "../../internal/part-templates/declareStageCarriagePart";

/**
 * Pure part templates for a wheeled stage carriage with replaceable wheels and residual load budgets.
 */
export namespace AutoMovieArchetypeStageCarriage {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Bound weight specification for a carriage or wheel leaf. */
  export type Weight = IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Weight,
    string
  >;

  /** Parameters declaring one carriage wheel leaf. */
  export interface IWheelParams {
    /** Outer rolling radius of the wheel in metres. */
    readonly radius: Measure;

    /** Inner axle bore radius in metres. */
    readonly boreRadius: Measure;

    /** Axial tread width of the wheel in metres. */
    readonly width: Measure;

    /** Measured mass of this wheel in kilograms when `weight` is omitted. */
    readonly kg: Measure;

    /** Named material; defaults to `"wood"`. */
    readonly material?: string;

    /** Explicit weight rule overriding measured `kg`. */
    readonly weight?: Weight;

    /** Optional radial mating fit on the `bore` port. */
    readonly fit?: IAutoMoviePartPort["fit"];

    /** Optional high-detail replacement form in the wheel's local frame. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Parameters declaring a two-wheel stage carriage with bounded elevation and detachable prop slot. */
  export interface ICarriageParams {
    /** Distance between left and right wheel centres along X in metres. */
    readonly track: Measure;

    /** Chassis width along X in metres. */
    readonly chassisWidth: Measure;

    /** Chassis height along Y in metres. */
    readonly chassisHeight: Measure;

    /** Chassis length along Z in metres. */
    readonly chassisLength: Measure;

    /** Elevating cradle height along Y in metres. */
    readonly cradleHeight: Measure;

    /** Elevating cradle length along Z in metres. */
    readonly cradleLength: Measure;

    /** Measured mass of the elevating cradle in kilograms when `cradleWeight` is omitted. */
    readonly cradleKg: Measure;

    /** Closed `[depression, elevation]` angular limits of the cradle hinge in degrees. */
    readonly elevationRange: readonly [Measure, Measure];

    /** Nominal rolling radius of the mounted wheels in metres. */
    readonly wheelRadius: Measure;

    /** Axial width of the mounted wheels in metres. */
    readonly wheelWidth: Measure;

    /** Independent left wheel occurrence exposing `bore`, `tread` and `rim`. */
    readonly leftWheel: IAutoMoviePart | IAutoMoviePartUse;

    /** Independent right wheel occurrence exposing `bore`, `tread` and `rim`. */
    readonly rightWheel: IAutoMoviePart | IAutoMoviePartUse;

    /** Named material of the chassis; defaults to `"wood"`. */
    readonly chassisMaterial?: string;

    /** Chassis weight rule; defaults to `{ type: "allocated", share: 1 }`. */
    readonly chassisWeight?: Weight;

    /** Named material of the cradle; defaults to `"steel"`. */
    readonly cradleMaterial?: string;

    /** Explicit cradle weight rule overriding measured `cradleKg`. */
    readonly cradleWeight?: Weight;

    /** Optional radial mating fit on both axle ports. */
    readonly axleFit?: IAutoMoviePartPort["fit"];

    /** Axial shoulder margin on each side of the wheel tread in metres; defaults to `0.01`. */
    readonly treadShoulder?: Measure;

    /** Rolling contact material on both wheel bands; defaults to `"iron"`. */
    readonly treadMaterial?: string;

    /** Optional display-only trim leaf (e.g. `weight: { type: "drawing" }`) exposing `base`. */
    readonly displayTrim?: IAutoMoviePart | IAutoMoviePartUse;

    /** Optional assembly total mass budget in kilograms allocated after actual child weights. */
    readonly totalKg?: number;
  }

  /** Declare one carriage wheel leaf exposing `bore`, `tread` and `rim`. */
  export function wheel(params: IWheelParams): IAutoMoviePartLeaf {
    return declareCarriageWheelPart(params);
  }

  /** Declare a stage carriage with independent wheel occurrences, elevation cradle and residual budget. */
  export function create(params: ICarriageParams): IAutoMoviePartAssembly {
    return declareStageCarriagePart(params);
  }
}
