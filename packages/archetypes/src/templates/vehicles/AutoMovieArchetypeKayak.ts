import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import {
  KAYAK_BANDS,
  KAYAK_BUILD,
  KAYAK_COLORS,
  KAYAK_REFERENCE,
  KAYAK_UNITS,
  declareKayakPart,
  type IKayakBuild,
  type KayakColored,
  type KayakDimension,
} from "../../internal/templates/kayak/declareKayakPart";

/** A sit-inside kayak floating at its waterline with cockpit coaming and sliding footbraces. */
export namespace AutoMovieArchetypeKayak {
  export type Affordance = "seat" | "leftFoot" | "rightFoot" | "leftFootSlide" | "rightFootSlide";
  export type Dimension = KayakDimension;
  export type Colored = KayakColored;
  export type IBuild = IKayakBuild;

  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = KAYAK_BANDS;
  export const BUILD: Readonly<IBuild> = KAYAK_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = KAYAK_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = KAYAK_UNITS;
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = KAYAK_REFERENCE;

  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareKayakPart(params);
  }
}
