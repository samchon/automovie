import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareRelayBatonPart } from "../../../internal/templates/sport-equipment/declareRelayBatonPart";


/** The baton that runners of a relay race hand on. */
export namespace AutoMovieArchetypeRelayBaton {
  export type Affordance = "grip" | "front" | "back";
  export type Dimension = "length" | "diameter" | "wall" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = {
    length: "m",
    diameter: "m",
    wall: "m",
    mass: "kg",
  };

  /** The authored color of a relay baton. */
  export const COLOR: string = "#d4a017";

  /** What a dimension is where the author states none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    length: 0.3,
    diameter: 0.04,
    wall: 0.0015,
    mass: 0.05,
  };

  /** A baton that is one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<"length" | "diameter" | "wall" | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly material?: string;
    readonly color?: string;
    readonly drawing?: import("@automovie/interface").IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a relay baton as one part that stands with its back end on `base`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRelayBatonPart(params);
  }
}


