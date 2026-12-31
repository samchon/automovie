import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import {
  OAR_BUILD,
  OAR_COLORS,
  OAR_REFERENCE,
  OAR_UNITS,
  declareOarPart,
  type IOarBuild,
  type OarColored,
  type OarDimension,
} from "../../internal/templates/oar/declareOarPart";

/** One oar in its horned lock with sweep, lift and feather hinges. */
export namespace AutoMovieArchetypeOar {
  export type Affordance = "grip" | "tip";
  export type Dimension = OarDimension;
  export type Colored = OarColored;
  export type IBuild = IOarBuild;

  export const BUILD: Readonly<IBuild> = OAR_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = OAR_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = OAR_UNITS;
  export const REFERENCE: Readonly<Record<Dimension, number>> = OAR_REFERENCE;

  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare one oar in its lock whose `base` port is the pivot on the boat. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareOarPart(params);
  }
}
