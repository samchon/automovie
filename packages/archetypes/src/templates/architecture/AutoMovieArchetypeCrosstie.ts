import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { CROSSTIE_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeCrosstie/CROSSTIE_CONSTANTS";
const { CROSSTIE_COLORS, CROSSTIE_REFERENCE, CROSSTIE_SIZES, CROSSTIE_UNITS } = CROSSTIE_CONSTANTS;
import { declareCrosstiePart } from "../../internal/templates/AutoMovieArchetypeCrosstie/declareCrosstiePart";

/** Declares a timber crosstie of a railway. */
export namespace AutoMovieArchetypeCrosstie {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = "edge" | "top";
  export type Dimension = "height" | "length" | "mass" | "width";
  export type Colored = "tie";

  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = CROSSTIE_UNITS;
  export const COLORS: Readonly<Record<Colored, string>> = CROSSTIE_COLORS;
  export const SIZES = CROSSTIE_SIZES;
  export type Section = keyof typeof SIZES.section;
  export type TieLength = keyof typeof SIZES.length;
  export const REFERENCE = CROSSTIE_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly section?: Section;
    readonly tieLength?: TieLength;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a timber railway crosstie as a reusable part exposing `top` and `edge` sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCrosstiePart(params);
  }
}
