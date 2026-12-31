import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCanoePart } from "../../internal/templates/canoe/declareCanoePart";
import type { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";

/** Declares a tandem canoe with two fixed seats. */
export namespace AutoMovieArchetypeCanoe {
  export type Model = AutoMovieArchetypeBoat.CanoeModel;
  export type Layup = AutoMovieArchetypeBoat.Layup;
  export type Dimension = AutoMovieArchetypeBoat.Dimension;
  export type Affordance = AutoMovieArchetypeBoat.Affordance;

  export const CHOICES = { model: ["prospector16", "discovery169", "spiritII", "minnesotaII"] as const } as const;

  export interface IPartParams extends Omit<AutoMovieArchetypeBoat.ICanoePartParams, "kind"> {}

  /** Declare a tandem canoe floating at its waterline with its bow toward local `+Z`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCanoePart(params);
  }
}
