import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareRingHandlePart } from "../../../internal/part-templates/declareRingHandlePart";
import { declareShearBladePart } from "../../../internal/part-templates/declareShearBladePart";
import { declareShearPart } from "../../../internal/part-templates/declareShearPart";

/**
 * Pure part templates for reusable blade, open ring handle and two-blade shear assemblies.
 */
export namespace AutoMovieArchetypeShear {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Bound weight specification for a blade or handle leaf. */
  export type Weight = IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Weight,
    string
  >;

  /** Parameters declaring an open ring handle leaf. */
  export interface IRingHandleParams {
    /** Inner bore diameter of the finger or thumb opening in metres. */
    readonly ringBore: Measure;

    /** Radial width of the ring rim in metres. */
    readonly rimWidth: Measure;

    /** Axial height of the ring rim in metres; defaults to `rimWidth`. */
    readonly rimHeight?: Measure;

    /** Measured mass of this handle in kilograms when `weight` is omitted. */
    readonly kg: Measure;

    /** Named material of the ring solid; defaults to `"steel"`. */
    readonly material?: string;

    /** Explicit weight rule overriding measured `kg`. */
    readonly weight?: Weight;

    /** Optional radial mating fit on the incoming `mount` port. */
    readonly fit?: IAutoMoviePartPort["fit"];

    /** Optional grip holding metadata editable independently of handle geometry. */
    readonly holds?: IAutoMoviePartSurface["holds"];

    /** Optional surface material override on the `grip` site. */
    readonly gripMaterial?: string;

    /** Optional high-detail replacement form in the handle's local frame. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Parameters declaring one rigid shear blade leaf. */
  export interface IBladeParams {
    /** Blade length from pivot to tip in metres. */
    readonly bladeLength: Measure;

    /** Blade width at the pivot in metres. */
    readonly bladeWidth: Measure;

    /** Steel thickness of one blade in metres. */
    readonly thickness: Measure;

    /** Shank distance from blade centre toward the handle mount in metres. */
    readonly shankLength: Measure;

    /** Measured mass of this blade in kilograms when `weight` is omitted. */
    readonly kg: Measure;

    /** Which face carries the pivot mate: `"top"` for the fixed lower half, `"bottom"` for the moving upper half. */
    readonly pivotSide: "top" | "bottom";

    /** Named material; defaults to `"steel"`. */
    readonly material?: string;

    /** Explicit weight rule overriding measured `kg`. */
    readonly weight?: Weight;

    /** Optional radial mating fit on the `pivot` port. */
    readonly pivotFit?: IAutoMoviePartPort["fit"];

    /** Optional radial mating fit on the `handleMount` port. */
    readonly handleFit?: IAutoMoviePartPort["fit"];

    /** Optional high-detail replacement form in the blade's local frame. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Parameters declaring a reusable two-blade shear assembly. */
  export interface IParams {
    /** Blade length from pivot to tip in metres. */
    readonly bladeLength: Measure;

    /** Blade width at the pivot in metres. */
    readonly bladeWidth: Measure;

    /** Thickness of one blade in metres. */
    readonly thickness: Measure;

    /** Shank offset from blade centre to each handle mount in metres. */
    readonly shankLength: Measure;

    /** Default mass per blade in kilograms when custom blades are omitted. */
    readonly bladeKg: Measure;

    /** Default inner finger bore diameter in metres when custom handles are omitted. */
    readonly ringBore: Measure;

    /** Default ring rim width in metres when custom handles are omitted. */
    readonly rimWidth: Measure;

    /** Default ring rim height in metres; defaults to `rimWidth`. */
    readonly rimHeight?: Measure;

    /** Default mass per handle in kilograms when custom handles are omitted. */
    readonly handleKg: Measure;

    /** Maximum blade opening angle in degrees. */
    readonly opening: Measure;

    /** Hinge opening direction; `"right"` opens `[0, opening]`, `"left"` opens `[-opening, 0]`. */
    readonly handedness?: "right" | "left";

    /** Default blade material; defaults to `"steel"`. */
    readonly bladeMaterial?: string;

    /** Default handle material; defaults to `"steel"`. */
    readonly handleMaterial?: string;

    /** Optional replacement fixed lower blade exposing `pivot`, `handleMount`, `cutEdge` and `tip`. */
    readonly lowerBlade?: IAutoMoviePart | IAutoMoviePartUse;

    /** Optional replacement moving upper blade exposing `pivot` and `handleMount`. */
    readonly upperBlade?: IAutoMoviePart | IAutoMoviePartUse;

    /** Optional replacement handle fixed to the lower blade exposing `mount` and `grip`. */
    readonly fingerHandle?: IAutoMoviePart | IAutoMoviePartUse;

    /** Optional replacement handle fixed to the upper blade exposing `mount` and `grip`. */
    readonly thumbHandle?: IAutoMoviePart | IAutoMoviePartUse;

    /** Optional assembly total mass budget in kilograms for allocated children. */
    readonly totalKg?: number;
  }

  /** Declare an open ring handle leaf exposing `mount` and `grip`. */
  export function ringHandle(params: IRingHandleParams): IAutoMoviePartLeaf {
    return declareRingHandlePart(params);
  }

  /** Declare one shear blade leaf exposing `pivot`, `handleMount`, `cutEdge` and `tip`. */
  export function blade(params: IBladeParams): IAutoMoviePartLeaf {
    return declareShearBladePart(params);
  }

  /** Declare a two-blade shear assembly keeping the fixed blade and both open rings separate. */
  export function create(params: IParams): IAutoMoviePartAssembly {
    return declareShearPart(params);
  }
}
