import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declarePramPart } from "../../internal/templates/pram/declarePramPart";

/** A pram on four wheels with a bassinet, push bar and optional hood or brake. */
export namespace AutoMovieArchetypePram {
  export type Affordance =
    | "grip" | "bassinet" | "axleStep" | "brakePedal"
    | "frontLeftSpin" | "frontRightSpin" | "backLeftSpin" | "backRightSpin"
    | "frontLeftSwivel" | "frontRightSwivel" | "hood" | "brake";
  export type Dimension =
    | "length" | "width" | "handleHeight" | "frontWheelDiameter" | "rearWheelDiameter"
    | "clearance" | "depth" | "floor" | "reach" | "grip" | "mass";
  export type Colored = "cloth" | "hood" | "frame" | "handle" | "wheels" | "tyres";
  export interface IHood { readonly radius: number; readonly cover: number; }
  export interface IBrake { readonly travel: number; readonly pedalLength: number; readonly pedalWidth: number; }
  export const COLORS: Readonly<Record<Colored, string>> = {
    cloth: "#3f5d7d", hood: "#b6c4d4", frame: "#8f979f", handle: "#4c5157", wheels: "#8a8d92", tyres: "#24272a",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", width: "m", handleHeight: "m", frontWheelDiameter: "m", rearWheelDiameter: "m",
    clearance: "m", depth: "m", floor: "m", reach: "m", grip: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 0.94, width: 0.6, handleHeight: 1.04, frontWheelDiameter: 0.22, rearWheelDiameter: 0.3,
    clearance: 0.15, depth: 0.25, floor: 0.03, reach: 0.3, grip: 0.03, mass: 9.6,
  };
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly frontWheels?: "swivel" | "fixed";
    readonly hood?: Readonly<IHood>;
    readonly brake?: Readonly<IBrake>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePramPart(params, { colors: COLORS, reference: REFERENCE });
  }
}