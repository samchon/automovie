import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declarePullingBoatPart } from "../../internal/templates/pullingBoat/declarePullingBoatPart";
import type { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";

/** Declares a pulling boat (launch) rowed by two people on each thwart. */
export namespace AutoMovieArchetypePullingBoat {
  export type Dimension = AutoMovieArchetypeBoat.Dimension;
  export type Affordance = AutoMovieArchetypeBoat.Affordance;

  export interface IPartParams extends Omit<AutoMovieArchetypeBoat.ILaunchPartParams, "kind"> {}

  /** Declare a pulling boat floating at its waterline with its bow toward local `+Z`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePullingBoatPart(params);
  }
}
