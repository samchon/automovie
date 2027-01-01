import { FORK_REFERENCE } from "../../internal/templates/fork/FORK_REFERENCE";
import { FORK_COLORS } from "../../internal/templates/fork/FORK_COLORS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareForkPart } from "../../internal/templates/fork/declareForkPart";

/** Declares a steel fork standing on its butt with its tines upward. */
export namespace AutoMovieArchetypeFork {
  /** Precision grip and axial face at the tips. */
  export type Affordance = "face" | "grip";

  /** The dimensions a fork reads, metres and kilograms. */
  export type Dimension = "blade" | "bladeWidth" | "tineLength" | "sheet" | "gripDiameter" | "gripLength" | "length" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    blade: "m", bladeWidth: "m", tineLength: "m", sheet: "m", gripDiameter: "m", gripLength: "m", length: "m", mass: "kg",
  };

  /** Published figures of a fork. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {};

  /** Coloured parts: the tines and the handle. */
  export type Colored = "tines" | "handle";

  /** Authored default colours. */
  export const COLORS: Readonly<Record<Colored, string>> = FORK_COLORS;

  /** Reference blade and grip measurements in metres. */
  export const REFERENCE: Readonly<Record<"blade" | "bladeWidth" | "gripDiameter", number>> = FORK_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, tines, handle and mass of a fork. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly tines?: number;
    readonly tineGap?: number;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly kg?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a fork standing on its butt with its tines along `+Y`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareForkPart(params);
  }
}
