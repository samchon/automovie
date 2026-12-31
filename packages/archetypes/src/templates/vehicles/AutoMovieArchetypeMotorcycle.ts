import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareMotorcyclePart } from "../../internal/templates/motorcycle/declareMotorcyclePart";

/** A motorcycle or scooter with two wheels, a seat and handlebar. */
export namespace AutoMovieArchetypeMotorcycle {
  export type Affordance =
    | "seat" | "leftGrip" | "rightGrip" | "leftFootrest" | "rightFootrest"
    | "frontSpin" | "rearSpin";
  export type Dimension =
    | "seatHeight" | "wheelbase" | "width" | "wheelDiameter" | "frontWheelDiameter" | "mass";
  export type Colored = "body" | "tyres" | "seat" | "metal";
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#b23a2e", tyres: "#1f2124", seat: "#2b2724", metal: "#8b9096",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    seatHeight: "m", wheelbase: "m", width: "m", wheelDiameter: "m", frontWheelDiameter: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    seatHeight: 0.79, wheelbase: 1.42, width: 0.78, wheelDiameter: 0.64, frontWheelDiameter: 0.64, mass: 190,
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMotorcyclePart(params, { colors: COLORS, reference: REFERENCE });
  }
}