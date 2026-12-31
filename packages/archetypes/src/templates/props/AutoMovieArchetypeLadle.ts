import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareLadlePart } from "../../internal/templates/ladle/declareLadlePart";

/** A steel ladle standing on its hook with its bowl toward `+Y`. */
export namespace AutoMovieArchetypeLadle {
  /** Precision handle grip, hook site and positive-Z bowl face. */
  export type Affordance = "face" | "grip" | "hook";

  /** The dimensions a ladle reads, metres and kilograms. */
  export type Dimension = "bowl" | "bowlWidth" | "bowlDepth" | "sheet" | "hook" | "gripDiameter" | "gripLength" | "length" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bowl: "m", bowlWidth: "m", bowlDepth: "m", sheet: "m", hook: "m",
    gripDiameter: "m", gripLength: "m", length: "m", mass: "kg",
  };

  /** Published figures of a ladle. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {};

  /** Coloured parts: bowl and handle. */
  export type Colored = "bowl" | "handle";

  /** Authored default colours. */
  export const COLORS: Readonly<Record<Colored, string>> = { bowl: "#b9bcc0", handle: "#b9bcc0" };

  /** Reference handle grip diameter in metres. */
  export const REFERENCE: Readonly<Record<"gripDiameter", number>> = { gripDiameter: 0.0095 };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes and mass of a ladle. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kg?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a ladle standing on its hook, with its bowl toward `+Y`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLadlePart(params, REFERENCE, COLORS);
  }
}
