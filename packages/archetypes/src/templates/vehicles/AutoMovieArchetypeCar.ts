import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareCarPart } from "../../internal/templates/car/declareCarPart";

/** A road car with four rolling wheels and side doors. */
export namespace AutoMovieArchetypeCar {
  export type Kind = "sedan" | "hatchback" | "van" | "pickup" | "own";
  export type Affordance =
    | "driverSeat" | "leftAperture" | "rightAperture"
    | "leftDoor" | "rightDoor"
    | "frontLeftSpin" | "frontRightSpin" | "rearLeftSpin" | "rearRightSpin";
  export type Dimension =
    | "length" | "width" | "height" | "wheelbase" | "wheelDiameter" | "tyreWidth"
    | "floorHeight" | "beltHeight" | "frontDoor" | "rearDoor" | "mass";
  export type Colored = "body" | "glass" | "tyres" | "trim" | "lamps";
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#8d9aa6", glass: "#9fc4d8", tyres: "#202326", trim: "#3f444a", lamps: "#f1e8b6",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", width: "m", height: "m", wheelbase: "m", wheelDiameter: "m", tyreWidth: "m",
    floorHeight: "m", beltHeight: "m", frontDoor: "m", rearDoor: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 4.63, width: 1.78, height: 1.435, wheelbase: 2.7, wheelDiameter: 0.632,
    tyreWidth: 0.205, floorHeight: 0.3, beltHeight: 1.05, frontDoor: 0.95, rearDoor: 0.85, mass: 1360,
  };
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly kind?: Kind;
    readonly drive?: "left" | "right";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCarPart(params, { colors: COLORS, reference: REFERENCE });
  }
}