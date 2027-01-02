import { HAMMOCK_REFERENCE } from "../../internal/templates/hammock/HAMMOCK_REFERENCE";
import { HAMMOCK_BUILD } from "../../internal/templates/hammock/HAMMOCK_BUILD";
import { HAMMOCK_COLORS } from "../../internal/templates/hammock/HAMMOCK_COLORS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareHammockPart } from "../../internal/templates/hammock/declareHammockPart";

/** Declares a quilted hammock between spreader bars roped to two posts along X. */
export namespace AutoMovieArchetypeHammock {
  /** Public affordances and controls. */
  export type Affordance = "hanger" | "top" | "load";
  /** Measurements of the hammock. */
  export type Dimension =
    | "span"
    | "anchorHeight"
    | "postDiameter"
    | "bedLength"
    | "bedWidth"
    | "bedThickness"
    | "barHeight"
    | "sag"
    | "barDiameter"
    | "ropeDiameter"
    | "swing"
    | "mass";
  /** Default colours. */
  export const COLORS: Readonly<Record<"cloth" | "post" | "bar" | "rope", string>> = HAMMOCK_COLORS;
  /** Build parameters of the ropes and cloth. */
  export interface IBuild {
    readonly ropes: readonly number[];
    readonly cloth: number;
  }
  /** Default build data. */
  export const BUILD: Readonly<IBuild> = HAMMOCK_BUILD;
  /** Reference values. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = HAMMOCK_REFERENCE;
  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, string>> = {
    span: "m",
    anchorHeight: "m",
    postDiameter: "m",
    bedLength: "m",
    bedWidth: "m",
    bedThickness: "m",
    barHeight: "m",
    sag: "m",
    barDiameter: "m",
    ropeDiameter: "m",
    swing: "deg",
    mass: "kg",
  };
  /** Compatibility create-style parameters. */
  export interface IParams extends Record<Exclude<Dimension, "swing">, number> {
    swing?: number;
    laden?: number;
    build?: Readonly<Partial<IBuild>>;
    colors?: Readonly<Partial<Record<"cloth" | "post" | "bar" | "rope", string>>>;
    location?: unknown;
    id?: string;
  }
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** What differs from the reference. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kg?: number;
    readonly laden?: PartMeasure;
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<"cloth" | "post" | "bar" | "rope", string>>>;
  }
  /** Declare a hammock standing between two posts along X. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHammockPart(params);
  }
}
