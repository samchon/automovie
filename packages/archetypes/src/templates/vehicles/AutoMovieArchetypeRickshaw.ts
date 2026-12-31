import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareRickshawPart } from "../../internal/templates/rickshaw/declareRickshawPart";
import { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A Rickshaw built on the drawn carriage template. */
export namespace AutoMovieArchetypeRickshaw {
  export type Dimension = AutoMovieArchetypeCart.Dimension;
  export type Affordance = AutoMovieArchetypeCart.Affordance;
  export type Colored = AutoMovieArchetypeCart.Colored;
  export type IPartParams = Omit<AutoMovieArchetypeCart.IPartParams, "kind">;
  export const COLORS = AutoMovieArchetypeCart.COLORS;
  export const UNITS = AutoMovieArchetypeCart.UNITS;
  export const REFERENCE = AutoMovieArchetypeCart.REFERENCE;
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRickshawPart(params);
  }
}