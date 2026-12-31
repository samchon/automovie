import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareLimberPart } from "../../internal/templates/limber/declareLimberPart";
import { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A Limber built on the drawn carriage template. */
export namespace AutoMovieArchetypeLimber {
  export type Dimension = AutoMovieArchetypeCart.Dimension;
  export type Affordance = AutoMovieArchetypeCart.Affordance;
  export type Colored = AutoMovieArchetypeCart.Colored;
  export type IPartParams = Omit<AutoMovieArchetypeCart.IPartParams, "kind">;
  export const COLORS = AutoMovieArchetypeCart.COLORS;
  export const UNITS = AutoMovieArchetypeCart.UNITS;
  export const REFERENCE = AutoMovieArchetypeCart.REFERENCE;
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLimberPart(params);
  }
}