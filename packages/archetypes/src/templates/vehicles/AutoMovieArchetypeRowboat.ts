import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareRowboatPart } from "../../internal/templates/rowboat/declareRowboatPart";
import type { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";

/** Declares a fixed-seat rowboat with two oars. */
export namespace AutoMovieArchetypeRowboat {
  export type Model = AutoMovieArchetypeBoat.RowboatModel;
  export type Dimension = AutoMovieArchetypeBoat.Dimension;
  export type Affordance = AutoMovieArchetypeBoat.Affordance;

  export const CHOICES = { model: ["thamesSkiff", "whitehallSkiff", "whitehall17"] as const } as const;
  export const REFERENCE = { measurements: { whitehall17: { draft: 0.15 } } } as const;

  export interface IPartParams extends Omit<AutoMovieArchetypeBoat.IRowboatPartParams, "kind"> {}

  /** Declare a rowboat floating at its waterline with its bow toward local `+Z`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRowboatPart(params);
  }
}
