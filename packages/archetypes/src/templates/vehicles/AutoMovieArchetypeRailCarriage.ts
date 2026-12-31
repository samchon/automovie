import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareRailCarriagePart } from "../../internal/templates/railCarriage/declareRailCarriagePart";

/** A level-boarding rail carriage with sliding side doors and rolling wheels. */
export namespace AutoMovieArchetypeRailCarriage {
  export type Affordance =
    | "threshold" | "doorway" | "aisle" | "seat" | "grabRail"
    | "leftDoor" | "rightDoor"
    | "frontLeftSpin" | "frontRightSpin" | "rearLeftSpin" | "rearRightSpin";
  export type Dimension = "length" | "width" | "height" | "floor" | "seatHeight" | "doorWidth" | "doorHeight" | "wheelDiameter" | "mass";
  export type Colored = "body" | "roof" | "floor" | "glass" | "seat" | "trim";
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#d7d9dc", roof: "#aeb2b6", floor: "#7a7f85", glass: "#9fc4d8", seat: "#365a8c", trim: "#5b6168",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", width: "m", height: "m", floor: "m", seatHeight: "m", doorWidth: "m",
    doorHeight: "m", wheelDiameter: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 22.86, width: 2.65, height: 3.4, floor: 1.016, seatHeight: 0.45, doorWidth: 1.3,
    doorHeight: 2.05, wheelDiameter: 0.72, mass: 32000,
  };
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRailCarriagePart(params, { colors: COLORS, reference: REFERENCE });
  }
}