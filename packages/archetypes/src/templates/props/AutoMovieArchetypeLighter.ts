import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareLighterPart } from "../../internal/templates/lighter/declareLighterPart";

/** Declares a pocket lighter with its wheel and button. */
export namespace AutoMovieArchetypeLighter {
  /** Public affordances. */
  export type Affordance = "flame" | "grip" | "valve" | "valvePad" | "wheel";
  /** Measurements of the lighter. */
  export type Dimension = "buttonDepth" | "buttonHeight" | "buttonTravel" | "diameter" | "flameHeight" | "length" | "mass" | "wheelDiameter" | "wheelWidth" | "width";
  /** Coloured parts. */
  export type Colored = "body" | "wheel" | "button";
  /** Authored default colours. */
  export const COLORS: Readonly<Record<Colored, string>> = { body: "#d94f3d", wheel: "#aeb2b5", button: "#d94f3d" };
  /** Compatibility build data. */
  export const BUILD: Readonly<Record<string, number>> = { wheel: 0.1, flame: 0.3, button: 0.5, strike: 90 };
  /** Compatibility reference figures. */
  export const MODELS: Readonly<Record<string, Readonly<Record<"length" | "width" | "diameter" | "mass", number>>>> = {
    J26: { length: 0.082, width: 0.025, diameter: 0.015, mass: 0.024667 },
    J25: { length: 0.062, width: 0.022, diameter: 0.011, mass: 0.013 },
  };
  /** Names a caller may choose from. */
  export const CHOICES = { model: ["J26", "J25"] as const } as const;
  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    buttonDepth: "m", buttonHeight: "m", buttonTravel: "m", diameter: "m", flameHeight: "m",
    length: "m", mass: "kg", wheelDiameter: "m", wheelWidth: "m", width: "m",
  };
  /** Compatibility create-style parameters. */
  export interface IParams {
    location?: unknown;
    id?: string;
    model?: string;
    build?: Readonly<Record<string, number>>;
    colors?: Readonly<Partial<Record<Colored, string>>>;
    [key: string]: unknown;
  }
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Model, build, sizes and mass of a lighter. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly model?: keyof typeof MODELS;
    readonly build?: Readonly<Record<string, number>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }
  /** Declare a pocket lighter upright on the origin. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLighterPart(params, MODELS, BUILD, COLORS);
  }
}
