import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareBicyclePart } from "../../internal/templates/bicycle/declareBicyclePart";

/** A bicycle with two rolling wheels, a frame, saddle and handlebar. */
export namespace AutoMovieArchetypeBicycle {
  export type Affordance =
    | "seat" | "leftGrip" | "rightGrip" | "leftPedal" | "rightPedal"
    | "frontSpin" | "rearSpin";
  export type Dimension =
    | "wheelDiameter" | "bottomBracket" | "saddleHeight" | "handlebarWidth"
    | "chainstay" | "saddleWidth" | "mass";
  export type Colored = "frame" | "metal" | "tyres" | "saddle" | "handlebar";
  export const COLORS: Readonly<Record<Colored, string>> = {
    frame: "#2c6fb7", metal: "#90959c", tyres: "#222528", saddle: "#2a2622", handlebar: "#30343a",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    wheelDiameter: "m", bottomBracket: "m", saddleHeight: "m", handlebarWidth: "m",
    chainstay: "m", saddleWidth: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    wheelDiameter: 0.687, bottomBracket: 0.275, saddleHeight: 0.71, handlebarWidth: 0.42,
    chainstay: 1.0, saddleWidth: 0.145, mass: 11,
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBicyclePart(params, { colors: COLORS, reference: REFERENCE });
  }
}