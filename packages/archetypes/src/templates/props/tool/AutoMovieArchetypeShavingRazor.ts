import { SHAVING_RAZOR_MODELS } from "../../../internal/templates/shavingRazor/SHAVING_RAZOR_MODELS";
import { SHAVING_RAZOR_REFERENCE } from "../../../internal/templates/shavingRazor/SHAVING_RAZOR_REFERENCE";
import { SHAVING_RAZOR_BUILD } from "../../../internal/templates/shavingRazor/SHAVING_RAZOR_BUILD";
import { SHAVING_RAZOR_COLORS } from "../../../internal/templates/shavingRazor/SHAVING_RAZOR_COLORS";
import { SHAVING_RAZOR_UNITS } from "../../../internal/templates/shavingRazor/SHAVING_RAZOR_UNITS";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareShavingRazorPart } from "../../../internal/templates/shavingRazor/declareShavingRazorPart";

/** Constructs either Mach3-format razor with a handle grip and upward cartridge. */
export namespace AutoMovieArchetypeShavingRazor {
  /** The affordance ids. */
  export type Affordance = "face" | "grip" | "pivot";

  /** The razor's dimensions. */
  export type Dimension =
    | "width" | "headLength" | "headHeight" | "headWidth" | "length" | "mass" | "pivot" | "bladeRise";

  /** How the blades lie in the cartridge. */
  export interface IBuild {
    bladeLength: number;
    bladeDepth: number;
    bladeField: number;
  }

  /** The build of a cartridge. */
  export const BUILD: Readonly<IBuild> = SHAVING_RAZOR_BUILD;

  /** What of a razor has a colour of its own. */
  export type Colored = "handle" | "cartridge" | "blades";

  /** The authored colours of a razor. */
  export const COLORS: Readonly<Record<Colored, string>> = SHAVING_RAZOR_COLORS;

  /** Metres for lengths, kilograms for the mass and degrees for a turn. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SHAVING_RAZOR_UNITS;

  /** The read razors. */
  export type Model = "edwinJagger" | "gilletteMach3";

  /** The read razors' lengths and masses. */
  export const MODELS: Readonly<Record<Model, Readonly<Record<"length" | "mass", number>>>> = SHAVING_RAZOR_MODELS;

  /** The names a caller may choose from. */
  export const CHOICES = { model: ["edwinJagger", "gilletteMach3"] as const } as const;

  /** Reference handle and cartridge measurements. */
  export const REFERENCE: Readonly<Record<"width" | "headWidth" | "headHeight" | "headLength", number>> = SHAVING_RAZOR_REFERENCE;

  /** Measured inputs for a specimen. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    width: number;
    headLength: number;
    headHeight: number;
    headWidth: number;
    length?: number;
    mass?: number;
    pivot?: number;
    bladeRise?: number;
    blades?: number;
    build?: Readonly<Partial<IBuild>>;
    colors?: Readonly<Partial<Record<Colored, string>>>;
    model?: Model | "specimen";
  }

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, sizes, blades, handle and mass of a razor. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly model?: Model;
    readonly blades?: number;
    readonly build?: Readonly<Partial<IBuild>>;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a razor along `+Z` from its butt with the cartridge face up.
   *
   * @param params What differs from the read razor.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareShavingRazorPart(params);
  }
}
