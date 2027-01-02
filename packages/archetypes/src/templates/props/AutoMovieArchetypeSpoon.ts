import { SPOON_REFERENCE } from "../../internal/templates/spoon/SPOON_REFERENCE";
import { SPOON_COLORS } from "../../internal/templates/spoon/SPOON_COLORS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareSpoonPart } from "../../internal/templates/spoon/declareSpoonPart";

/** A steel spoon standing on its butt with its bowl toward `+Y`. */
export namespace AutoMovieArchetypeSpoon {
  /** Precision `grip` facing `-Z` and `face` on the bowl's `+Z` side. */
  export type Affordance = "face" | "grip";

  /** The dimensions a spoon reads, metres and kilograms. */
  export type Dimension = "bowl" | "bowlWidth" | "bowlDepth" | "sheet" | "gripDiameter" | "gripLength" | "length" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bowl: "m", bowlWidth: "m", bowlDepth: "m", sheet: "m",
    gripDiameter: "m", gripLength: "m", length: "m", mass: "kg",
  };

  /** Coloured parts: bowl and handle. */
  export type Colored = "bowl" | "handle";

  /** Authored default colours. */
  export const COLORS: Readonly<Record<Colored, string>> = SPOON_COLORS;

  /** Reference specimen measurements in metres and kilograms. */
  export const REFERENCE: Readonly<Record<"length" | "bowl" | "gripDiameter" | "mass", number>> = SPOON_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, handle and mass of a spoon. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly kg?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a spoon standing on its butt, with its bowl toward `+Y`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSpoonPart(params);
  }
}
