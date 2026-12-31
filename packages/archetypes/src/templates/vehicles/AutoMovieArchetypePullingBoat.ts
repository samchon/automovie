import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declarePullingBoatPart } from "../../internal/templates/pullingBoat/declarePullingBoatPart";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";

/** A launch rowed by crews on fixed thwarts, built on the open boat template. */
export namespace AutoMovieArchetypePullingBoat {
  export type Dimension = AutoMovieArchetypeBoat.Dimension;
  export type Affordance = AutoMovieArchetypeBoat.Affordance;
  export type Colored = AutoMovieArchetypeBoat.Colored;
  export type IPartParams = Omit<AutoMovieArchetypeBoat.IPartParams, "kind">;
  export const COLORS = AutoMovieArchetypeBoat.COLORS;
  export const UNITS = AutoMovieArchetypeBoat.UNITS;
  export const REFERENCE = AutoMovieArchetypeBoat.REFERENCE;
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePullingBoatPart(params);
  }
}