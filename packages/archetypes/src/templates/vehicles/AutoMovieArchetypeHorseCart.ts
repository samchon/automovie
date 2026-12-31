import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { IHorseCartPartInput } from "../../internal/templates/horseCart/IHorseCartPartInput";
import { declareHorseCartPart } from "../../internal/templates/horseCart/declareHorseCartPart";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A two-wheeled cart drawn by one horse, or another animal in a harness. */
export namespace AutoMovieArchetypeHorseCart {
  export type Model = keyof typeof AutoMovieArchetypeCart.MODELS.figures.cart;
  export type Dimension = AutoMovieArchetypeCart.Dimension;
  export type Affordance = AutoMovieArchetypeCart.Affordance;
  export type IPartParams = IHorseCartPartInput;

  export const CHOICES = { model: ["multiUse", "dennettGig"] as const } as const;

  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHorseCartPart(params);
  }
}
