import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { BATHTUB_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeBathtub/BATHTUB_CONSTANTS";
const { BATHTUB_BANDS, BATHTUB_COLORS, BATHTUB_REFERENCE, BATHTUB_UNITS } = BATHTUB_CONSTANTS;
import { declareBathtubPart } from "../../internal/templates/AutoMovieArchetypeBathtub/declareBathtubPart";

/** A bath built in between walls, with an apron and a well to sit in. */
export namespace AutoMovieArchetypeBathtub {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = "bottom" | "edge" | "top" | "seat" | "backrest";
  export type Dimension =
    | "length" | "mass" | "rim" | "waterDepth" | "wellDepth" | "wellLength" | "wellWidth" | "width";
  export type Colored = "body";

  export const COLORS: Readonly<Record<Colored, string>> = BATHTUB_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = BATHTUB_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = BATHTUB_BANDS;
  export const REFERENCE = BATHTUB_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly source?: "published" | "specimen";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export type IInput = IPartParams;

  /** Declare a bath as a part whose ports and sites carry the names of {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBathtubPart(params);
  }
}
