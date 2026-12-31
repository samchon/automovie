import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareCanoePart } from "../../internal/templates/canoe/declareCanoePart";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";

/** A tandem canoe with two fixed seats, built on the open boat template. */
export namespace AutoMovieArchetypeCanoe {
  export type Model = AutoMovieArchetypeBoat.Model;
  export type Dimension = AutoMovieArchetypeBoat.Dimension;
  export type Affordance = AutoMovieArchetypeBoat.Affordance;
  export type Colored = AutoMovieArchetypeBoat.Colored;
  export type IPartParams = Omit<AutoMovieArchetypeBoat.IPartParams, "kind">;
  export const COLORS = AutoMovieArchetypeBoat.COLORS;
  export const UNITS = AutoMovieArchetypeBoat.UNITS;
  export const REFERENCE = AutoMovieArchetypeBoat.REFERENCE;
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCanoePart(params);
  }
}