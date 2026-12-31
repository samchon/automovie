import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { SWITCH_CONSTANTS } from "../../internal/templates/switch/SWITCH_CONSTANTS";
const { SWITCH_BANDS, SWITCH_REFERENCE, SWITCH_UNITS } = SWITCH_CONSTANTS;
import { declareSwitchPart } from "../../internal/templates/switch/declareSwitchPart";

/** A wall-mounted rocker switch or round call button. */
export namespace AutoMovieArchetypeSwitch {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Kind = "rocker" | "button";
  export const KINDS: readonly Kind[] = ["rocker", "button"];
  export const CHOICES = { kind: KINDS } as const;
  export type AuthoredDimension = "height" | "size" | "width" | "travel" | "tilt" | "faceDepth" | "plateDepth" | "margin" | "mass";
  export type Dimension = keyof typeof SWITCH_UNITS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SWITCH_UNITS;
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = SWITCH_BANDS;
  export const REFERENCE = SWITCH_REFERENCE;
  export interface IPartParams extends Readonly<Partial<Record<AuthoredDimension, Measure>>> {
    readonly kind?: Kind;
    readonly colors?: Readonly<Partial<Record<"plate" | "face", string>>>;
  }
  export function part(params: IPartParams = { kind: "rocker" }): IAutoMoviePartAssembly {
    return declareSwitchPart(params);
  }
}