import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { RANGE_CONSTANTS } from "../../internal/templates/range/RANGE_CONSTANTS";
import { declareRangePart } from "../../internal/templates/range/declareRangePart";

const { RANGE_BANDS, RANGE_BUILD, RANGE_COLORS, RANGE_UNITS } = RANGE_CONSTANTS;

/** A freestanding range: a hob with its knobs over an oven with a drop-down door. */
export namespace AutoMovieArchetypeRange {
  export type Affordance =
    | "top"
    | "oven"
    | "ovenDoor"
    | "ovenGrip"
    | "rack"
    | `knob${number}`
    | `zone${number}`;

  export type Dimension = "depth" | "height" | "mass" | "width";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = RANGE_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = RANGE_BANDS;

  export interface IZone {
    readonly diameter: number;
    readonly x: number;
    readonly z: number;
    readonly knob: number;
  }

  export interface IHandle {
    readonly length: number;
    readonly radius: number;
    readonly mount: number;
    readonly drop: number;
    readonly reach: number;
  }

  export interface IBuild {
    readonly plinth: number;
    readonly fascia: number;
    readonly door: number;
    readonly wall: number;
    readonly gap: number;
    readonly swing: number;
    readonly rack: { readonly height: number; readonly thickness: number };
    readonly handle: IHandle;
    readonly knob: {
      readonly radius: number;
      readonly length: number;
      readonly turn: number;
      readonly mark: { readonly width: number; readonly height: number; readonly depth: number };
    };
    readonly ring: number;
    readonly zones: readonly IZone[];
  }

  export const BUILD: Readonly<IBuild> = RANGE_BUILD;
  export type Colored = "body" | "dark" | "metal" | "knob";
  export const COLORS: Readonly<Record<Colored, string>> = RANGE_COLORS;

  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly mass?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly build?: Readonly<Partial<IBuild>>;
    readonly sizes?: "published" | "specimen";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export type IInput = IPartParams;

  /** Declare a freestanding range as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRangePart(params);
  }
}
