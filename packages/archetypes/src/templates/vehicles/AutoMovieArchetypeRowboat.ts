import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareRowboatPart } from "../../internal/templates/rowboat/declareRowboatPart";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";

/** A rowboat with a fixed seat and two oars, built on the open boat template. */
export namespace AutoMovieArchetypeRowboat {
  export type Model = AutoMovieArchetypeBoat.Model;
  export type Dimension = AutoMovieArchetypeBoat.Dimension;
  export type Affordance = AutoMovieArchetypeBoat.Affordance;
  export type Colored = AutoMovieArchetypeBoat.Colored;
  export type IPartParams = Omit<AutoMovieArchetypeBoat.IPartParams, "kind">;
  export const COLORS = AutoMovieArchetypeBoat.COLORS;
  export const UNITS = AutoMovieArchetypeBoat.UNITS;
  export const REFERENCE = AutoMovieArchetypeBoat.REFERENCE;
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRowboatPart(params);
  }
}