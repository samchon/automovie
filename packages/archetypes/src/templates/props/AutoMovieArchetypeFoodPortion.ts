import { FOOD_PORTION_SIZES } from "../../internal/templates/foodportion/FOOD_PORTION_SIZES";
import { FOOD_PORTION_COLORS } from "../../internal/templates/foodportion/FOOD_PORTION_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareFoodPortionPart } from "../../internal/templates/foodportion/declareFoodPortionPart";

/** A plated portion of food: a steak, a piece cut from it or a morsel. */
export namespace AutoMovieArchetypeFoodPortion {
  /** The three portions: a whole steak, a bite-sized piece and a morsel. */
  export type Kind = "steak" | "piece" | "morsel";

  /** Every kind. */
  export const KINDS: readonly Kind[] = ["steak", "piece", "morsel"];

  /** The public sites: `top`, `rest` and the centre `pick`. */
  export type Affordance = "top" | "rest" | "pick";

  /** The width, the height, the depth and the mass. */
  export type Dimension = keyof ISize;

  /** A portion's size, metres and kilograms. */
  export interface ISize {
    /** The portion's width along `X`, metres. */
    width: number;
    /** The portion's height along `Y`, metres. */
    height: number;
    /** The portion's depth along `Z`, metres. */
    depth: number;
    /** The portion's mass, kilograms. */
    mass: number;
  }

  /** Estimated size and mass of each kind, metres and kilograms. */
  export const SIZES: Readonly<Record<Kind, Readonly<ISize>>> = FOOD_PORTION_SIZES;

  /** Default colour of each kind. */
  export const COLORS: Readonly<Record<Kind, string>> = FOOD_PORTION_COLORS;

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, sizes and mass of a portion. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Measured indentation of the food; omit for a rigid surface. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    /** A whole steak when absent. */
    readonly kind?: Kind;
    /** Mass, kilograms. Absent, a default kind keeps its mass and authored sizes weigh as water. */
    readonly kg?: number;
    /** Its colour, as `#rrggbb`. */
    readonly color?: string;
  }

  /**
   * Declare a portion of food lying on the origin.
   *
   * It has `top`, `pick` at the middle of it, and `rest`, its underside.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFoodPortionPart(params);
  }
}
