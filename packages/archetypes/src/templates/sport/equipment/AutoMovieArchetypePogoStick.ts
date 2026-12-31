import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declarePogoStickPart } from "../../../internal/templates/sport-equipment/declarePogoStickPart";
/** A pogo stick. */
export namespace AutoMovieArchetypePogoStick {
  export type Affordance = "tip" | "leftGrip" | "rightGrip" | "leftPedal" | "rightPedal";
  export type Dimension = "leg" | "compression" | "stemLength" | "barrelDiameter" | "boreDiameter" | "shaftDiameter" | "footHeight" | "footDiameter" | "handleWidth" | "handleDiameter" | "gripLength" | "pedalLength" | "pedalDepth" | "pedalThickness" | "mass";
  export const COLORS: Readonly<Record<"barrel" | "grips" | "shaft" | "foot", string>> = { barrel: "#8a8d91", grips: "#2c2f33", shaft: "#adb8c0", foot: "#4a4d52" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = { leg: "m", compression: "m", stemLength: "m", barrelDiameter: "m", boreDiameter: "m", shaftDiameter: "m", footHeight: "m", footDiameter: "m", handleWidth: "m", handleDiameter: "m", gripLength: "m", pedalLength: "m", pedalDepth: "m", pedalThickness: "m", mass: "kg" };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = { leg: 0.6, compression: 0.15, stemLength: 0.72, barrelDiameter: 0.06, boreDiameter: 0.036, shaftDiameter: 0.032, footHeight: 0.05, footDiameter: 0.07, handleWidth: 0.48, handleDiameter: 0.03, gripLength: 0.13, pedalLength: 0.12, pedalDepth: 0.08, pedalThickness: 0.024, mass: 3.5 };
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly colors?: Readonly<Partial<Record<"barrel" | "grips" | "shaft" | "foot", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declarePogoStickPart(params); }
}
