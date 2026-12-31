import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { KERB_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeKerb/KERB_CONSTANTS";
const { KERB_BANDS, KERB_COLOR, KERB_FORMS, KERB_REFERENCE, KERB_UNITS } = KERB_CONSTANTS;
import { declareKerbPart } from "../../internal/templates/AutoMovieArchetypeKerb/declareKerbPart";

/** Declares a concrete road kerb or free-standing concrete step. */
export namespace AutoMovieArchetypeKerb {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Kind = "kerb" | "step";
  export const KINDS: readonly Kind[] = ["kerb", "step"];
  export type Affordance = "top" | "edge";
  export type Dimension = "height" | "unitHeight" | "depth" | "length" | "batterWidth" | "batterHeight" | "mass";
  export type Colored = "block";

  export interface IForm {
    readonly name: string;
    readonly bedded: boolean;
    readonly color?: string;
  }
  export const COLOR = KERB_COLOR;
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = KERB_FORMS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = KERB_UNITS;
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = KERB_BANDS;
  export const REFERENCE = KERB_REFERENCE;
  export const CHOICES = { kind: KINDS } as const;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly kind?: Kind;
    readonly form?: IForm;
    readonly color?: string;
  }
  export type IInput = IPartParams;

  /** Declare a road kerb or concrete step as a reusable part. */
  export function part(params: IPartParams = { kind: "kerb" }): IAutoMoviePartAssembly {
    return declareKerbPart(params);
  }
}
