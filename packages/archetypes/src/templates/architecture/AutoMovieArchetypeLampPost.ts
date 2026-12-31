import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { LAMP_POST_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeLampPost/LAMP_POST_CONSTANTS";
const { LAMP_POST_BANDS, LAMP_POST_COLORS, LAMP_POST_REFERENCE, LAMP_POST_UNITS } = LAMP_POST_CONSTANTS;
import { declareLampPostPart } from "../../internal/templates/AutoMovieArchetypeLampPost/declareLampPostPart";

/** Declares a lamp post with ground base, tapered shaft and post-top luminaire. */
export namespace AutoMovieArchetypeLampPost {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = "post" | "light";
  export type Dimension = keyof typeof LAMP_POST_UNITS;
  export type Colored = keyof typeof LAMP_POST_COLORS;
  export const COLORS: Readonly<Record<Colored, string>> = LAMP_POST_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = LAMP_POST_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = LAMP_POST_BANDS;
  export const REFERENCE = LAMP_POST_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a lamp post as a composable part exposing `post` and `light` sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLampPostPart(params);
  }
}
