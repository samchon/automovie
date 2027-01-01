import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { declareShirt } from "../../internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/declareShirt";
import type { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

/** A shirt cut that can stand alone or supply the upper block of another garment. */
export namespace AutoMovieArchetypeShirtDraft {
  /** Keep the caller's location, measures and optional styling on the cut. */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
    style?: AutoMovieArchetypeShirt.IStyle,
  ): IAutoMovieGarmentDeclaration {
    return declareShirt(location, params, style);
  }
}
