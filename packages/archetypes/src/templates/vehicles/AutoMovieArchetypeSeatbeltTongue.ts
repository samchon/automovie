import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { SEATBELT_TONGUE_COLORS } from "../../internal/templates/seatbeltTongue/SEATBELT_TONGUE_COLORS";
import { SEATBELT_TONGUE_REFERENCE } from "../../internal/templates/seatbeltTongue/SEATBELT_TONGUE_REFERENCE";
import { SEATBELT_TONGUE_UNITS } from "../../internal/templates/seatbeltTongue/SEATBELT_TONGUE_UNITS";
import type { SeatbeltTongueColored } from "../../internal/templates/seatbeltTongue/SeatbeltTongueColored";
import type { SeatbeltTongueDimension } from "../../internal/templates/seatbeltTongue/SeatbeltTongueDimension";
import type { SeatbeltTonguePlateDimension } from "../../internal/templates/seatbeltTongue/SeatbeltTonguePlateDimension";
import type { SeatbeltTongueStatedDimension } from "../../internal/templates/seatbeltTongue/SeatbeltTongueStatedDimension";
import { declareSeatbeltTonguePart } from "../../internal/templates/seatbeltTongue/declareSeatbeltTonguePart";

/** The metal tongue of a car's seat belt. */
export namespace AutoMovieArchetypeSeatbeltTongue {
  export type Affordance = "grip" | "mouth" | "tip";
  export type PlateDimension = SeatbeltTonguePlateDimension;
  export type StatedDimension = SeatbeltTongueStatedDimension;
  export type Dimension = SeatbeltTongueDimension;
  export type Colored = SeatbeltTongueColored;

  export const COLORS: Readonly<Record<Colored, string>> = SEATBELT_TONGUE_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SEATBELT_TONGUE_UNITS;
  export const REFERENCE: Readonly<Record<Dimension, number>> = SEATBELT_TONGUE_REFERENCE;

  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** The seatbelt tongue as a part, joining a buckle by `tip` or a stowed rest by `mouth`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSeatbeltTonguePart(params);
  }
}
