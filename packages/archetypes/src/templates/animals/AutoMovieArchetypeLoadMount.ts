import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartMount,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";
import { attachLoadMount } from "../../internal/templates/equid/part-templates/attachLoadMount";
import { declareLoadBoxPart } from "../../internal/templates/equid/part-templates/declareLoadBoxPart";
import { declareLoadMountPart } from "../../internal/templates/equid/part-templates/declareLoadMountPart";

/**
 * Pure part templates for an animal body attachment mount with independently bound side loads.
 */
export namespace AutoMovieArchetypeLoadMount {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Bound weight specification for a load leaf. */
  export type Weight = IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Weight,
    string
  >;

  /** Parameters declaring one rigid pack box leaf. */
  export interface ILoadParams {
    /** Box span along the carrier's back in metres. */
    readonly length: Measure;

    /** Box height down the carrier's side in metres. */
    readonly height: Measure;

    /** Box thickness outward from the mounting pad in metres. */
    readonly thickness: Measure;

    /** Measured mass of this box in kilograms when `weight` is omitted. */
    readonly kg: Measure;

    /** Named surface material; defaults to `"wood"`. */
    readonly material?: string;

    /** Flat sRGB swatch, `#rrggbb`; defaults to authored wood brown. */
    readonly color?: string;

    /** Explicit weight rule overriding measured `kg`. */
    readonly weight?: Weight;

    /** Optional radial mating specification on the inner `base` port. */
    readonly fit?: IAutoMoviePartPort["fit"];

    /** Optional high-detail replacement form in the leaf's local frame. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Parameters declaring an animal body load mount with optional left and right loads. */
  export interface IParams {
    /** Half-width from spine center to each side mounting face in metres. */
    readonly halfSpan: Measure;

    /** Length of the saddle pad along the spine in metres. */
    readonly padLength: Measure;

    /** Optional radial fit on the incoming carrier `base` port. */
    readonly supportFit?: IAutoMoviePartPort["fit"];

    /** Optional radial fit shared by the outgoing `leftMount` and `rightMount` ports. */
    readonly loadFit?: IAutoMoviePartPort["fit"];

    /** Optional load attached permanently to `leftMount`; omit for an open or separately staged side. */
    readonly leftLoad?: IAutoMoviePart | IAutoMoviePartUse;

    /** Optional load attached permanently to `rightMount`; omit for an open or separately staged side. */
    readonly rightLoad?: IAutoMoviePart | IAutoMoviePartUse;

    /** Optional assembly total mass budget in kilograms for allocated children. */
    readonly totalKg?: number;
  }

  /** Declare one rigid box load leaf exposing `base`, `outer`, `rest` and `grip`. */
  export function loadBox(params: ILoadParams): IAutoMoviePartLeaf {
    return declareLoadBoxPart(params);
  }


  /** Options for mounting a load mount onto a separately declared carrier with clearance settling. */
  export interface IAttachOptions extends IParams {
    readonly site?: string;
    readonly frame?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
    readonly clearParts?: readonly string[];
    readonly toward?: readonly [number, number, number];
    readonly gap?: number;
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Declare a body attachment mount as a composable part assembly. */
  export function part(params: IParams): IAutoMoviePartAssembly {
    return declareLoadMountPart(params);
  }

  /** Mount a load mount onto a wearer's saddle site through `AutoMovieArchetypePart.attach`. */
  export function attach(
    wearer: IAutoMoviePartMount["wearer"],
    options: IAttachOptions,
  ): IAutoMoviePartUse {
    return attachLoadMount(wearer, options);
  }
}
