import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareCableCarPart } from "../../internal/templates/cableCar/declareCableCarPart";

/** A cable car cabin hung from its cable, with benches and sliding double doors. */
export namespace AutoMovieArchetypeCableCar {
  export type Affordance = "hanger" | "frontDoor" | "rearDoor" | "inside" | "frontSeat" | "rearSeat";
  export type Dimension =
    | "hangerLength" | "hangerDiameter" | "cabinLength" | "cabinWidth" | "cabinHeight"
    | "wall" | "sill" | "doorWidth" | "seatHeight" | "seatDepth" | "mass";
  export type Colored = "paint" | "frame" | "glass" | "hanger" | "floor" | "benches";
  export interface IBuild { readonly swing?: number; }
  export const BUILD: Readonly<IBuild> = { swing: 5 };
  export const COLORS: Readonly<Record<Colored, string>> = {
    paint: "#c0392b", frame: "#5b6268", glass: "#b7d3e2", hanger: "#6c737a", floor: "#69635a", benches: "#7d5c39",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    hangerLength: "m", hangerDiameter: "m", cabinLength: "m", cabinWidth: "m", cabinHeight: "m",
    wall: "m", sill: "m", doorWidth: "m", seatHeight: "m", seatDepth: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    hangerLength: 1.6, hangerDiameter: 0.08, cabinLength: 2.4, cabinWidth: 1.8, cabinHeight: 2.1,
    wall: 0.05, sill: 0.7, doorWidth: 1.1, seatHeight: 0.45, seatDepth: 0.42, mass: 900,
  };
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCableCarPart(params, { colors: COLORS, reference: REFERENCE });
  }
}