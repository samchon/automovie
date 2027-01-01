import { POTTERY_WHEEL_REFERENCE } from "../../internal/templates/potterywheel/POTTERY_WHEEL_REFERENCE";
import { POTTERY_WHEEL_COLORS } from "../../internal/templates/potterywheel/POTTERY_WHEEL_COLORS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declarePotteryWheelPart } from "../../internal/templates/potterywheel/declarePotteryWheelPart";

/** Declares a potter's wheel with stand, endlessly turning head and thrown clay on the origin. */
export namespace AutoMovieArchetypePotteryWheel {
  /** Public affordances and controls. */
  export type Affordance = "head" | "outside" | "inside" | "mark" | "raise";
  /** Measurements of the wheel and clay. */
  export type Dimension = keyof ISize;
  /** Coloured parts. */
  export type Colored = "stand" | "head" | "clay";
  /** Default colours. */
  export const COLORS: Readonly<Record<Colored, string>> = POTTERY_WHEEL_COLORS;
  /** Sizes of the wheel and clay. */
  export interface ISize {
    readonly height: number;
    readonly head: number;
    readonly headThickness: number;
    readonly column: number;
    readonly clay: number;
    readonly floor: number;
    readonly wall: number;
    readonly start: number;
    readonly rise: number;
    readonly mark: number;
    readonly mass: number;
  }
  /** Compatibility create-style parameters. */
  export interface IParams {
    location?: unknown;
    id?: string;
    fixed?: Readonly<Partial<ISize>>;
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  /** Reference sizes. */
  export const REFERENCE: Readonly<ISize> = POTTERY_WHEEL_REFERENCE;
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** What differs from the reference wheel. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kg?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  /** Declare a potter's wheel standing on the origin along +Y. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePotteryWheelPart(params);
  }
}
