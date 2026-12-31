import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { IRickshawPartInput } from "../../internal/templates/rickshaw/IRickshawPartInput";
import { declareRickshawPart } from "../../internal/templates/rickshaw/declareRickshawPart";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A rickshaw drawn by a runner. */
export namespace AutoMovieArchetypeRickshaw {
  export type Model = keyof typeof AutoMovieArchetypeCart.MODELS.figures.rickshaw;
  export type Dimension = AutoMovieArchetypeCart.Dimension;
  export type Affordance = AutoMovieArchetypeCart.Affordance;
  export type IPartParams = IRickshawPartInput;

  export const CHOICES = { model: ["edo89210382", "edo90360001", "powerhouse245268"] as const } as const;

  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRickshawPart(params);
  }
}
