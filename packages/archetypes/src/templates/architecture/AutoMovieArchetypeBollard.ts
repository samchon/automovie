import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { BOLLARD_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeBollard/BOLLARD_CONSTANTS";
const { BOLLARD_BANDS, BOLLARD_COLORS, BOLLARD_MODELS, BOLLARD_UNITS } = BOLLARD_CONSTANTS;
import { declareBollardPart } from "../../internal/templates/AutoMovieArchetypeBollard/declareBollardPart";

/** Declares a steel bollard on the ground. */
export namespace AutoMovieArchetypeBollard {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = "post" | "top";
  export type Dimension = "diameter" | "height" | "mass";
  export type Colored = "shaft";
  export type Source = "published" | "specimen";

  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = BOLLARD_UNITS;

  export const COLORS: Readonly<Record<Colored, string>> = BOLLARD_COLORS;

  /** Reliance Foundry R-1007 steel pipe bollards. */
  export const MODELS = BOLLARD_MODELS;

  export type Model = keyof typeof MODELS;

  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = BOLLARD_BANDS;

  export const CHOICES = {
    model: ["R-1007-04", "R-1007-06", "R-1007-08", "R-1007-10"] as const,
  } as const;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly model?: Model;
    readonly source?: Source;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  export type IInput = IPartParams;

  /** Declare a steel bollard as a reusable part exposing `post` and `top` sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBollardPart(params);
  }
}
