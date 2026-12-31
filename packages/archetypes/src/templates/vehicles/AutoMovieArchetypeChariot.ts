import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareChariotPart } from "../../internal/templates/chariot/declareChariotPart";
import { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A Chariot built on the drawn carriage template. */
export namespace AutoMovieArchetypeChariot {
  export type Dimension = AutoMovieArchetypeCart.Dimension;
  export type Affordance = AutoMovieArchetypeCart.Affordance;
  export type Colored = AutoMovieArchetypeCart.Colored;
  export type IPartParams = Omit<AutoMovieArchetypeCart.IPartParams, "kind">;
  export const COLORS = AutoMovieArchetypeCart.COLORS;
  export const UNITS = AutoMovieArchetypeCart.UNITS;
  export const REFERENCE = AutoMovieArchetypeCart.REFERENCE;
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareChariotPart(params);
  }
}