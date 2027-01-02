import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareLoadMountPart } from "../../internal/templates/equid/part-templates/declareLoadMountPart";
import type { AutoMovieArchetypeLoadMount } from "./AutoMovieArchetypeLoadMount";

/** A support for loads carried on opposite sides of an animal. */
export namespace AutoMovieArchetypeLoadCarrier {
  /** Declare the support for independently supplied loads. */
  export function part(params: AutoMovieArchetypeLoadMount.IParams): IAutoMoviePartAssembly {
    return declareLoadMountPart(params);
  }
}
