import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareHorseCartPart } from "../../internal/templates/horseCart/declareHorseCartPart";
import { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A HorseCart built on the drawn carriage template. */
export namespace AutoMovieArchetypeHorseCart {
  export type Dimension = AutoMovieArchetypeCart.Dimension;
  export type Affordance = AutoMovieArchetypeCart.Affordance;
  export type Colored = AutoMovieArchetypeCart.Colored;
  export type IPartParams = Omit<AutoMovieArchetypeCart.IPartParams, "kind">;
  export const COLORS = AutoMovieArchetypeCart.COLORS;
  export const UNITS = AutoMovieArchetypeCart.UNITS;
  export const REFERENCE = AutoMovieArchetypeCart.REFERENCE;
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHorseCartPart(params);
  }
}