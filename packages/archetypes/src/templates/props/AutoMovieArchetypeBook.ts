import { BOOK_REFERENCE } from "../../internal/templates/book/BOOK_REFERENCE";
import { BOOK_COLORS } from "../../internal/templates/book/BOOK_COLORS";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareBookPart } from "../../internal/templates/book/declareBookPart";

/** Declares a closed book lying on its back about the origin, its spine at `-X`. */
export namespace AutoMovieArchetypeBook {
  /** The measurements a book reads. */
  export type Dimension = "length" | "mass" | "thickness" | "width" | "leaf";

  /** Coloured parts of a book. */
  export type Colored = "cover" | "pages";

  /** Default book colours. */
  export const COLORS: Readonly<Record<Colored, string>> = BOOK_COLORS;

  /** Compatibility create-style parameters. */
  export interface IParams extends Record<Dimension, number> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    cover?: number;
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Reference paperback measurements and mass. */
  export const REFERENCE: Readonly<Pick<IParams, Dimension>> = BOOK_REFERENCE;

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", mass: "kg", thickness: "m", width: "m", leaf: "m",
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes and mass of a book. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "cover", PartMeasure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /** Declare a closed book on its back at the origin, its spine at `-X`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBookPart(params);
  }
}
