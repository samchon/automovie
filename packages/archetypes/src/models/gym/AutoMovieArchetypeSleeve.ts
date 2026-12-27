import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareLoadedBarPart } from "../../internal/part-templates/declareLoadedBarPart";
import { declareSleevePart } from "../../internal/part-templates/declareSleevePart";
import { declareSleevePlatePart } from "../../internal/part-templates/declareSleevePlatePart";

/**
 * Pure part templates for rotating barbell sleeves, installable weight plates and loaded bars.
 */
export namespace AutoMovieArchetypeSleeve {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Bound weight specification for a bar, sleeve or plate leaf. */
  export type Weight = IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Weight,
    string
  >;

  /** Parameters declaring one circular weight plate leaf. */
  export interface IPlateParams {
    /** Outer diameter of the plate in metres. */
    readonly outerDiameter: Measure;

    /** Central bore diameter mating the sleeve in metres. */
    readonly boreDiameter: Measure;

    /** Axial thickness of the plate in metres. */
    readonly thickness: Measure;

    /** Measured mass of the plate in kilograms when `weight` is omitted. */
    readonly kg: Measure;

    /** Named surface material; defaults to `"cast-iron"`. */
    readonly material?: string;

    /** Explicit weight rule overriding measured `kg`. */
    readonly weight?: Weight;

    /** Fit specification identifier; defaults to `"olympic-sleeve"`. */
    readonly fitSpec?: string;

    /** Closed `[minimum, maximum]` radial clearance in metres; defaults to `[0, 0.002]`. */
    readonly clearance?: readonly [Measure, Measure];

    /** Explicit radial fit overriding `fitSpec` and `clearance`. */
    readonly fit?: IAutoMoviePartPort["fit"];

    /** Optional high-detail replacement form in the plate's local frame. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** One fixed plate occurrence installed on a sleeve. */
  export interface IPlateInstall {
    /** Stable local occurrence key identifying this installed plate. */
    readonly key: string;

    /** Plate part declaration or part use exposing `base` and `next` ports. */
    readonly part: IAutoMoviePart | IAutoMoviePartUse;
  }

  /** Parameters declaring a rotating sleeve assembly accepting fixed plates. */
  export interface ISleeveParams {
    /** Total loadable length of the sleeve in metres. */
    readonly length: Measure;

    /** Outer sleeve pilot diameter in metres. */
    readonly diameter: Measure;

    /** Axial width of the inner collar shoulder in metres. */
    readonly collarWidth: Measure;

    /** Measured mass of the sleeve alone in kilograms when `weight` is omitted. */
    readonly kg: Measure;

    /** Named surface material; defaults to `"steel"`. */
    readonly material?: string;

    /** Explicit weight rule overriding measured `kg`. */
    readonly weight?: Weight;

    /** Fit specification identifier; defaults to `"olympic-sleeve"`. */
    readonly fitSpec?: string;

    /** Closed `[minimum, maximum]` radial clearance in metres; defaults to `[0, 0.002]`. */
    readonly clearance?: readonly [Measure, Measure];

    /** Explicit radial fit overriding `fitSpec` and `clearance`. */
    readonly fit?: IAutoMoviePartPort["fit"];

    /** Permanently installed plates stacked along the sleeve; omit loose staged plates. */
    readonly plates?: readonly IPlateInstall[];

    /** Spin joint limits in degrees or `"endless"`; defaults to `"endless"`. */
    readonly spinRange?: IAutoMoviePartAxis["range"];

    /** Optional high-detail replacement form for the sleeve body. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];

    /** Optional assembly total mass budget in kilograms for allocated children. */
    readonly totalKg?: number;
  }

  /** Parameters composing a barbell shaft with left and right sleeve assemblies. */
  export interface IBarParams {
    /** Shaft length between the two inner sleeve shoulders in metres. */
    readonly between: Measure;

    /** Shaft diameter where gripped in metres. */
    readonly shaftDiameter: Measure;

    /** Distance between left and right hand grip centres in metres. */
    readonly grip: Measure;

    /** Axial grip span per hand in metres. */
    readonly hand: Measure;

    /** Measured mass of the shaft alone in kilograms when `weight` is omitted. */
    readonly shaftKg: Measure;

    /** Left sleeve assembly mounted at `+X`. */
    readonly leftSleeve: IAutoMoviePart | IAutoMoviePartUse;

    /** Right sleeve assembly mounted at `-X`. */
    readonly rightSleeve: IAutoMoviePart | IAutoMoviePartUse;

    /** Named shaft material; defaults to `"steel"`. */
    readonly material?: string;

    /** Explicit shaft weight rule overriding measured `shaftKg`. */
    readonly weight?: Weight;

    /** Optional assembly total mass budget in kilograms for allocated children. */
    readonly totalKg?: number;
  }

  /** Declare one weight plate leaf exposing `base`, `next` and `grip`. */
  export function plate(params: IPlateParams): IAutoMoviePartLeaf {
    return declareSleevePlatePart(params);
  }

  /** Declare a rotating sleeve exposing `base`, `mount`, `end` and `spin`. */
  export function create(params: ISleeveParams): IAutoMoviePartAssembly {
    return declareSleevePart(params);
  }

  /** Compose a barbell shaft with independent left and right rotating sleeves. */
  export function bar(params: IBarParams): IAutoMoviePartAssembly {
    return declareLoadedBarPart(params);
  }
}
