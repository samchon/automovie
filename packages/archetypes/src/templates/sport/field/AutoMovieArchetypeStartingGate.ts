import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareStartingGatePart } from "../../../internal/templates/sport-field/declareStartingGatePart";

/** A race starting gate with front leaves and a rear door for each stall. */
export namespace AutoMovieArchetypeStartingGate {
  export type Affordance = `door${number}` | `rear${number}` | `stall${number}`;
  export type Dimension =
    | "pitch" | "depth" | "height" | "doorHeight" | "doorFoot" | "partition"
    | "leafThickness" | "swing" | "mass" | "stalls";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    pitch: "m", depth: "m", height: "m", doorHeight: "m", doorFoot: "m", partition: "m",
    leafThickness: "m", swing: "degrees", mass: "kg", stalls: "",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    pitch: 2.5, depth: 2.6, height: 2.6, doorHeight: 1.2, doorFoot: 0.3, partition: 0.08,
    leafThickness: 0.03, swing: 105, mass: 3500, stalls: 14,
  };

  export interface IPartParams {
    readonly stalls?: number;
    readonly pitch?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly depth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly height?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly doorHeight?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly doorFoot?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly partition?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly leafThickness?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly swing?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly colors?: Readonly<Partial<Record<"frame" | "door" | "partition", string>>>;
  }

  /** Declare a starting gate standing back along -Z from its base. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareStartingGatePart(params);
  }
}
