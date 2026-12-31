import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { IChariotPartInput } from "../../internal/templates/chariot/IChariotPartInput";
import { declareChariotPart } from "../../internal/templates/chariot/declareChariotPart";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A pair's chariot, after the six from the tomb of Tutankhamun. */
export namespace AutoMovieArchetypeChariot {
  export type Model = keyof typeof AutoMovieArchetypeCart.MODELS.figures.chariot;
  export type Dimension = AutoMovieArchetypeCart.Dimension;
  export type Affordance = AutoMovieArchetypeCart.Affordance;
  export type IPartParams = IChariotPartInput;

  export const CHOICES = { model: ["carter120", "carter121", "carter122", "carter161", "carter332", "carter333"] as const } as const;

  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareChariotPart(params);
  }
}
