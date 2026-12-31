import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareCartPart } from "../../internal/templates/cart/declareCartPart";

/** A cart with spoked rolling wheels and shafts or a pole for drawing. */
export namespace AutoMovieArchetypeCart {
  export type Kind = "cart" | "carriage" | "chariot" | "limber" | "rickshaw";
  export type Affordance =
    | "coupling" | "seat" | "footboard" | "inside" | "edge" | "chest" | "pintle" | "load"
    | "leftGrip" | "rightGrip" | "leftSpin" | "rightSpin"
    | "frontLeftSpin" | "frontRightSpin" | "rearLeftSpin" | "rearRightSpin" | "box";
  export type Dimension =
    | "length" | "width" | "wheelDiameter" | "frontWheelDiameter" | "wheelbase" | "track"
    | "seatHeight" | "floorHeight" | "floorWidth" | "floorDepth" | "poleLength"
    | "shaftLength" | "shaftSpacing" | "gripHeight" | "mass";
  export type Colored = "body" | "wheel" | "trim" | "metal";
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#8d6b43", wheel: "#6f5335", trim: "#4b3a28", metal: "#777c82",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", width: "m", wheelDiameter: "m", frontWheelDiameter: "m", wheelbase: "m",
    track: "m", seatHeight: "m", floorHeight: "m", floorWidth: "m", floorDepth: "m",
    poleLength: "m", shaftLength: "m", shaftSpacing: "m", gripHeight: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 2.2, width: 1.2, wheelDiameter: 1.1, frontWheelDiameter: 0.9, wheelbase: 2.4,
    track: 1.4, seatHeight: 0.5, floorHeight: 0.55, floorWidth: 0.9, floorDepth: 1.2,
    poleLength: 2.4, shaftLength: 2.2, shaftSpacing: 1.1, gripHeight: 0.82, mass: 120,
  };
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly kind?: Kind;
    readonly hood?: boolean;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCartPart(params, { colors: COLORS, reference: REFERENCE });
  }
}