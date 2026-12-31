import type { IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartUse } from "@automovie/interface";

import { declareCasterPart } from "../../internal/templates/transport/part-templates/declareCasterPart";
import { declareHelmPart } from "../../internal/templates/transport/part-templates/declareHelmPart";
import { runnerAxle } from "../../internal/templates/transport/part-templates/runnerAxle";
import { declareSpokedRingPart } from "../../internal/templates/transport/part-templates/declareSpokedRingPart";
import { declareTyrePart } from "../../internal/templates/transport/part-templates/declareTyrePart";
import { declareWheelHubPart } from "../../internal/templates/transport/part-templates/declareWheelHubPart";
import { declareWheelModulePart } from "../../internal/templates/transport/part-templates/declareWheelModulePart";

/**
 * Reusable running-gear, hub, tyre, spoked ring, bounded steering helm,
 * swivel caster and paired-axle part templates (AC31).
 *
 * Every builder returns plain immutable `IAutoMoviePart` declarations with
 * explicit ports, controls, sites and optional rolling bands. Geometry, mass,
 * radial fit and rolling clearance evaluation belong to the compiler.
 */
export namespace AutoMovieArchetypeWheelModule {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Bound weight specification for a wheel leaf. */
  export type Weight = IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Weight,
    string
  >;

  /** Radial mating specification for hub pilots and wheel bores. */
  export interface IRadialFit {
    /** Shared specification identifier matched across hub pilot and wheel bore. */
    readonly spec: string;

    /** Closed `[minimum, maximum]` radial clearance interval in metres (bore minus pilot). */
    readonly clearance: readonly [Measure, Measure];
  }

  /** Dimensions and options for a rotating wheel hub carrying a flange and pilot. */
  export interface IHubParams {
    /** Carrier block width along X in metres. Default `0.4`. */
    readonly carrierWidth?: Measure;

    /** Carrier block height along Y in metres. Default `0.02`. */
    readonly carrierHeight?: Measure;

    /** Carrier block depth along Z in metres. Default `0.4`. */
    readonly carrierDepth?: Measure;

    /** Rotating flange outer radius in metres. Default `0.08`. */
    readonly flangeRadius?: Measure;

    /** Rotating flange axial thickness in metres. Default `0.02`. */
    readonly flangeThickness?: Measure;

    /** Centering pilot radius in metres. Default `0.02`. */
    readonly pilotRadius?: Measure;

    /** Centering pilot protrusion above the flange face in metres. Default `0.02`. */
    readonly pilotLength?: Measure;

    /** Hub structural material. Default `"steel"`. */
    readonly material?: string;

    /** Volumetric density in kg/m^3 for hub parts. Default `7850`. */
    readonly densityKgPerM3?: Measure;

    /** Optional radial mating specification published on the `mount` port. */
    readonly fit?: IRadialFit;

    /** Optional high-detail replacement drawing for the rotating flange. */
    readonly flangeDrawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Dimensions and options for a cylindrical road tyre or detachable service wheel. */
  export interface ITyreParams {
    /** Outer tread radius in metres. Default `0.3`. */
    readonly radius?: Measure;

    /** Axial tyre width along local `+Y` in metres. Default `0.2`. */
    readonly width?: Measure;

    /** Center mounting bore radius in metres. Default `0.02`. */
    readonly boreRadius?: Measure;

    /** Tyre tread material. Default `"rubber"`. */
    readonly material?: string;

    /** Physical mass rule for the wheel leaf. Default `{ type: "measured", kg: 2 }`. */
    readonly weight?: Weight;

    /** Optional radial mating specification published on the `seat` port. */
    readonly fit?: IRadialFit;

    /** Optional high-detail replacement form in the tyre's local frame. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Shared ring-and-spoke geometry usable as either a cart wheel or a steering helm. */
  export interface ISpokedRingParams {
    /** Outer ring radius in metres. Default `0.35`. */
    readonly outerRadius?: Measure;

    /** Inner ring radius in metres. Default `0.31`. */
    readonly innerRadius?: Measure;

    /** Ring axial thickness along `+Y` in metres. Default `0.04`. */
    readonly thickness?: Measure;

    /** Central hub boss outer radius in metres. Default `0.05`. */
    readonly hubRadius?: Measure;

    /** Central bore radius in metres. Default `0.015`. */
    readonly boreRadius?: Measure;

    /** Number of equally spaced radial spokes. Default `6`. */
    readonly spokes?: 4 | 6 | 8;

    /** Cross-sectional spoke bar width and thickness in metres. Default `0.02`. */
    readonly spokeSize?: Measure;

    /** Structural material. Default `"wood"`. */
    readonly material?: string;

    /** Volumetric density in kg/m^3. Default `700`. */
    readonly densityKgPerM3?: Measure;

    /** Optional high-detail replacement drawing for the outer rim. */
    readonly rimDrawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Bounded steering helm reusing a spoked ring without synthesizing a rolling band. */
  export interface IHelmParams {
    /** Replaceable wheel assembly exposing `seat` and `grip`. Default `spokedRing()`. */
    readonly wheel?: IAutoMoviePart | IAutoMoviePartUse;

    /** Pedestal column height along `+Y` in metres. Default `0.9`. */
    readonly columnHeight?: Measure;

    /** Pedestal column radius in metres. Default `0.04`. */
    readonly columnRadius?: Measure;

    /** Finite rotational travel `[min, max]` in degrees. Default `[-540, 540]`. */
    readonly range?: readonly [Measure, Measure];

    /** Pedestal material. Default `"steel"`. */
    readonly material?: string;
  }

  /** Rolling contact band parameters for a wheel mounted on a rotating hub. */
  export interface IBandSpec {
    /** Effective rolling radius in metres. */
    readonly radius: Measure;

    /** Axial contact band `[low, high]` in metres along the wheel `tread` port `+Y`. */
    readonly interval: readonly [Measure, Measure];

    /** Rolling contact material. Default `"rubber"`. */
    readonly material?: string;

    /** Maximum perpendicular axis offset over `interval` in metres. Default `0`. */
    readonly coaxialGap?: Measure;

    /** Maximum directed angular separation in degrees. Default `0`. */
    readonly coaxialAngle?: Measure;
  }

  /** Complete rotating wheel module combining a hub, wheel and optional rolling band. */
  export interface IModuleParams {
    /** Replaceable hub exposing `base`, `mount`, `spin` control and optional `liftMount` site. */
    readonly hub?: IAutoMoviePart | IAutoMoviePartUse;

    /** Replaceable wheel exposing `seat`, the `tread` axis at one edge and `mark` midway across the tread. */
    readonly wheel?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Rolling band specification, or `null` to omit rolling contact (for a free-spinning hub).
     * When omitted, the radius is the perpendicular distance from the tread axis to the
     * wheel's mark. The default rubber band covers the middle 80% of the tread.
     */
    readonly band?: IBandSpec | null;

    /** Visual detail intent applied to the mounted wheel occurrence. */
    readonly wheelDetail?: "low" | "high";

    /** Optional total mass budget in kilograms when children use `allocated` shares. */
    readonly totalKg?: number;
  }

  /** Independent swivel-and-roll caster assembly with optional brake latch preserving both axes. */
  export type ICasterParams = {
    /** Effective rolling radius in metres. Omit to measure the rim. The default wheel has radius 0.06 m. */
    readonly wheelRadius?: Measure;

    /** Horizontal trail offset between swivel axis and wheel axle in metres. Default `0.03`. */
    readonly trail?: Measure;

    /** Vertical drop from mounting plate to wheel axle in metres. Default `0.08`. */
    readonly forkDrop?: Measure;

    /** Whether to declare a `brake` channel locking both `swivel` and `roll` without removing either axis. Default `true`. */
    readonly braked?: boolean;

    /** Rolling band material. Default `"rubber"`. */
    readonly material?: string;
  } & (
    | { readonly wheel?: undefined; readonly wheelWidth?: Measure }
    | {
        /** Replacement with a near-face seat and tread origin, and a mid-tread mark. */
        readonly wheel: IAutoMoviePart | IAutoMoviePartUse;
        /** Axial width in metres, used to centre the fork over the supplied wheel. */
        readonly wheelWidth: Measure;
      }
  );

  /** Carrier beam mounting two independent wheel modules with optional asymmetric steering. */
  export interface IPairedAxleParams {
    /** Replaceable left wheel module exposing `base`, `mark`, `spin` and optional `road` band. */
    readonly left?: IAutoMoviePart | IAutoMoviePartUse;

    /** Replaceable right wheel module exposing `base`, `mark`, `spin` and optional `road` band. */
    readonly right?: IAutoMoviePart | IAutoMoviePartUse;

    /** Track spacing between left and right mounts along X in metres. Default `1.0`. */
    readonly track?: Measure;

    /** Carrier beam total width along X in metres. Default `2.0`. */
    readonly carrierWidth?: Measure;

    /** Carrier beam height along Y in metres. Default `0.02`. */
    readonly carrierHeight?: Measure;

    /** Carrier beam depth along Z in metres. Default `0.6`. */
    readonly carrierDepth?: Measure;

    /** Optional steering limits `[min, max]` in degrees enabling independent `leftSteer`/`rightSteer` pivots. */
    readonly steerRange?: readonly [Measure, Measure];

    /** Whether both child modules publish a `road` band to forward as `leftRoad`/`rightRoad`. Default `true`. */
    readonly rolling?: boolean;
  }

  /** Declare a rotating steel hub assembly with carrier base, rotating flange and centering pilot. */
  export function hub(params: IHubParams = {}): IAutoMoviePartAssembly {
    return declareWheelHubPart(params);
  }

  /** Declare a detachable tyre with a `mark` on its rolling circle, midway across the tread. */
  export function tyre(params: ITyreParams = {}): IAutoMoviePartLeaf {
    return declareTyrePart(params);
  }

  /**
   * Declare shared ring-and-spoke geometry with keyed spoke copies and no rolling band.
   *
   * The rim's `mark` lies on the rolling circle for a cart wheel mounted with `compose`.
   * Mount on a bounded hinge for a helm.
   */
  export function spokedRing(
    params: ISpokedRingParams = {},
  ): IAutoMoviePartAssembly {
    return declareSpokedRingPart(params);
  }

  /** Declare a bounded steering helm reusing spoked-ring geometry with zero rolling bands. */
  export function helm(params: IHelmParams = {}): IAutoMoviePartAssembly {
    return declareHelmPart(params);
  }

  /**
   * Compose a rotating wheel module by permanently mounting a wheel onto a rotating hub flange.
   *
   * Keeps one single `spin` coordinate and optionally publishes a coaxial rolling `road` band.
   */
  export function compose(params: IModuleParams = {}): IAutoMoviePartAssembly {
    return declareWheelModulePart(params);
  }

  /** Declare an independent swivel-and-roll caster preserving both coordinates through optional braking. */
  export function caster(params: ICasterParams = {}): IAutoMoviePartAssembly {
    return declareCasterPart(params);
  }

  /**
   * Mount two independent wheel modules on one carrier beam with optional independent steering pivots.
   *
   * This Runner preset puts the left wheel at `+X`. Each `base` meets a level axle pointing out,
   * so a roll toward `+Z` turns `leftSpin` up and `rightSpin` down. Steering turns about `+Y`.
   */
  export function pairedAxle(
    params: IPairedAxleParams = {},
  ): IAutoMoviePartAssembly {
    return runnerAxle(params);
  }
}
