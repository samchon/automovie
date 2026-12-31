import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { SANDBAG_CONSTANTS } from "../../internal/templates/sandbag/SANDBAG_CONSTANTS";
const { SANDBAG_BANDS, SANDBAG_REFERENCE, SANDBAG_UNITS } = SANDBAG_CONSTANTS;
import { declareSandbagPart } from "../../internal/templates/sandbag/declareSandbagPart";

/** A filled laid sandbag. */
export namespace AutoMovieArchetypeSandbag {
  export type Dimension = keyof typeof SANDBAG_UNITS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SANDBAG_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = SANDBAG_BANDS;
  export const REFERENCE = SANDBAG_REFERENCE;
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<"bag", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSandbagPart(params);
  }
}