import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declarePotLidPart } from "../../internal/templates/cookingpot/declarePotLidPart";
import type { AutoMovieArchetypeCookingPot } from "./AutoMovieArchetypeCookingPot";

/** A freestanding lid sized to fit the specified pot diameter. */
export namespace AutoMovieArchetypePotLid {
  /** Declare the part at its own origin. */
  export function part(params: AutoMovieArchetypeCookingPot.ILidPartParams): IAutoMoviePartAssembly {
    return declarePotLidPart(params);
  }
}
