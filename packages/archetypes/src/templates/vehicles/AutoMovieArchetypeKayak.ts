import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareKayakPart } from "../../internal/templates/kayak/declareKayakPart";

/** A sit-inside kayak with an open cockpit and sliding footbraces. */
export namespace AutoMovieArchetypeKayak {
  export type Affordance = "seat" | "leftFoot" | "rightFoot" | "leftFootSlide" | "rightFootSlide";
  export type Dimension =
    | "length" | "beam" | "depth" | "draft" | "mass" | "cockpitLength" | "cockpitWidth"
    | "seatHeight" | "seatWidth" | "seatDepth" | "seatAstern" | "footAhead"
    | "footSpacing" | "footTravel" | "plateWidth" | "plateHeight";
  export type Colored = "hull" | "fittings" | "seat";
  export const COLORS: Readonly<Record<Colored, string>> = {
    hull: "#e8a33d", fittings: "#2d3136", seat: "#202326",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", beam: "m", depth: "m", draft: "m", mass: "kg", cockpitLength: "m",
    cockpitWidth: "m", seatHeight: "m", seatWidth: "m", seatDepth: "m", seatAstern: "m",
    footAhead: "m", footSpacing: "m", footTravel: "m", plateWidth: "m", plateHeight: "m",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 3.66, beam: 0.74, depth: 0.38, draft: 0.1, mass: 22, cockpitLength: 1.2,
    cockpitWidth: 0.5, seatHeight: 0.2, seatWidth: 0.38, seatDepth: 0.32, seatAstern: 0.13,
    footAhead: 0.53, footSpacing: 0.24, footTravel: 0.2, plateWidth: 0.12, plateHeight: 0.3,
  };
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKayakPart(params, { colors: COLORS, reference: REFERENCE });
  }
}