import { SIGN_POST_CHOICES } from "../../internal/templates/sign-post/SIGN_POST_CHOICES";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { SIGN_POST_CONSTANTS } from "../../internal/templates/sign-post/SIGN_POST_CONSTANTS";
const { SIGN_POST_BANDS, SIGN_POST_MODELS, SIGN_POST_REFERENCE, SIGN_POST_UNITS } = SIGN_POST_CONSTANTS;
import { declareSignPostPart } from "../../internal/templates/sign-post/declareSignPostPart";

/** An upright post carrying a sign blank. */
export namespace AutoMovieArchetypeSignPost {
  export type Model = keyof typeof MODELS;
  export type Colored = "post" | "sign";
  export type Outline = readonly Readonly<Record<"x" | "y", number>>[];
  export type Dimension = keyof typeof SIGN_POST_UNITS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SIGN_POST_UNITS;
  export const MODELS = SIGN_POST_MODELS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = SIGN_POST_BANDS;
  export const CHOICES = SIGN_POST_CHOICES;
  export const REFERENCE = SIGN_POST_REFERENCE;
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly model?: Model;
    readonly source?: "published" | "specimen";
    readonly outline?: Outline;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSignPostPart(params);
  }
}
