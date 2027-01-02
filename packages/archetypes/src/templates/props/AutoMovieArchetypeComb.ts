import { COMB_REFERENCE } from "../../internal/templates/comb/COMB_REFERENCE";
import { COMB_COLORS } from "../../internal/templates/comb/COMB_COLORS";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCombPart } from "../../internal/templates/comb/declareCombPart";

/** Constructs a pocket comb with a sideways spine grip and downward working edge. */
export namespace AutoMovieArchetypeComb {
  /** Lateral `grip` and downward `face`. */
  export type Affordance = "face" | "grip";

  /** Dimensions of the comb. */
  export type Dimension = "length" | "width" | "thickness" | "toothHeight" | "toothWidth" | "toothGap" | "toothThickness" | "mass";

  /** Coloured parts. */
  export type Colored = "spine" | "teeth";

  /** Authored default colours. */
  export const COLORS: Readonly<Record<Colored, string>> = COMB_COLORS;

  /** Compatibility create-style parameters. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    length: number;
    width: number;
    thickness: number;
    mass: number;
    toothHeight?: number;
    toothWidth?: number;
    toothGap?: number;
    toothThickness?: number;
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", width: "m", thickness: "m", toothHeight: "m", toothWidth: "m",
    toothGap: "m", toothThickness: "m", mass: "kg",
  };

  /** Reference specimen measurements and mass. */
  export const REFERENCE: Readonly<Pick<IParams, "length" | "width" | "thickness" | "mass">> = COMB_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, teeth and mass of a comb. */
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly width?: PartMeasure;
    readonly thickness?: PartMeasure;
    readonly toothHeight?: PartMeasure;
    readonly toothThickness?: PartMeasure;
    readonly teeth?: number;
    readonly toothGap?: number;
    readonly kg?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a pocket comb standing on its teeth along `+Z`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCombPart(params);
  }
}
