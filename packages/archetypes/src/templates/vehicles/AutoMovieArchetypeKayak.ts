import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { IKayakBuild } from "../../internal/templates/kayak/IKayakBuild";
import { KAYAK_BANDS } from "../../internal/templates/kayak/KAYAK_BANDS";
import { KAYAK_BUILD } from "../../internal/templates/kayak/KAYAK_BUILD";
import { KAYAK_COLORS } from "../../internal/templates/kayak/KAYAK_COLORS";
import { KAYAK_REFERENCE } from "../../internal/templates/kayak/KAYAK_REFERENCE";
import { KAYAK_UNITS } from "../../internal/templates/kayak/KAYAK_UNITS";
import type { KayakColored } from "../../internal/templates/kayak/KayakColored";
import type { KayakDimension } from "../../internal/templates/kayak/KayakDimension";
import { declareKayakPart } from "../../internal/templates/kayak/declareKayakPart";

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
