import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { HANDHOLD_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeHandhold/HANDHOLD_CONSTANTS";
const { HANDHOLD_BANDS, HANDHOLD_BUILD, HANDHOLD_COLORS, HANDHOLD_KINDS, HANDHOLD_STRAPS, HANDHOLD_UNITS } = HANDHOLD_CONSTANTS;
import { declareHandholdPart } from "../../internal/templates/AutoMovieArchetypeHandhold/declareHandholdPart";

/** Declares a transit grab pole or hanging strap on an overhead rail. */
export namespace AutoMovieArchetypeHandhold {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Kind = "pole" | "strap";
  export const KINDS: readonly Kind[] = HANDHOLD_KINDS;
  export type Affordance = "pole" | "rail" | "strap" | "swing";
  export type Dimension = keyof typeof HANDHOLD_UNITS;
  export type Colored = keyof typeof HANDHOLD_COLORS;
  export type Strap = keyof typeof HANDHOLD_STRAPS;
  export interface IBuild {
    readonly loop: number;
    readonly opening: number;
    readonly clamp: number;
    readonly clampWidth: number;
    readonly swing: number;
    readonly give: number;
  }
  export const BUILD: Readonly<IBuild> = HANDHOLD_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = HANDHOLD_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = HANDHOLD_UNITS;
  export const STRAPS = HANDHOLD_STRAPS;
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = HANDHOLD_BANDS;
  export const CHOICES = { kind: KINDS } as const;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly kind?: Kind;
    readonly strap?: Strap;
    readonly sizes?: "published" | "specimen";
    readonly build?: Partial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a transit grab pole or hanging strap as a composable part. */
  export function part(params: IPartParams = { kind: "pole" }): IAutoMoviePartAssembly {
    return declareHandholdPart(params);
  }
}
