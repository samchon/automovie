import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { ICarriagePartInput } from "../../internal/templates/carriage/ICarriagePartInput";
import { declareCarriagePart } from "../../internal/templates/carriage/declareCarriagePart";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A closed horse-drawn carriage, a brougham. */
export namespace AutoMovieArchetypeCarriage {
  export type Model = keyof typeof AutoMovieArchetypeCart.MODELS.figures.carriage;
  export type Dimension = AutoMovieArchetypeCart.Dimension;
  export type Affordance = AutoMovieArchetypeCart.Affordance;
  export type IPartParams = ICarriagePartInput;

  export const CHOICES = { model: ["brewster", "minerStevens", "peters"] as const } as const;

  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCarriagePart(params);
  }
}
