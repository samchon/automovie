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
  export const COLORS: Readonly<Record<Colored, string>> = {
    stand: "#4a4d50",
    head: "#7b8086",
    clay: "#9c6b4a",
  };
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
  export const REFERENCE: Readonly<ISize> = {
    height: 0.75,
    head: 0.35,
    headThickness: 0.03,
    column: 0.12,
    clay: 0.08,
    floor: 0.02,
    wall: 0.015,
    start: 0.1,
    rise: 0.12,
    mark: 0.1,
    mass: 18,
  };
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** What differs from the reference wheel. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kg?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  /** Declare a potter's wheel standing on the origin along +Y. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePotteryWheelPart(params, REFERENCE, COLORS);
  }
}
