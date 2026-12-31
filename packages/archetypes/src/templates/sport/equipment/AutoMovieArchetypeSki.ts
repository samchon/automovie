import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareSkiPart } from "../../../internal/templates/sport-equipment/declareSkiPart";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

/** A ski. */
export namespace AutoMovieArchetypeSki {
  export type Shape = "tip" | "waist" | "tail" | "stance" | "tipLength" | "tipRise" | "tailLength" | "tailRise" | "endWidth" | "endThickness" | "camber" | "contact" | "soleLength" | "bindingLength" | "bindingWidth" | "bindingHeight" | "heelLift" | "linearMass";
  export type Dimension = Shape | "length" | "thickness" | "mass" | "flex";
  export type Affordance = "leftEdge" | "rest" | "rightEdge" | "stance" | "heelLift" | "bindingRelease" | `binding${number}`;
  export type Length = "163cm" | "169cm" | "175cm" | "180cm" | "specimen";
  export const LENGTHS: Readonly<Record<Exclude<Length, "specimen">, Readonly<Partial<Record<Dimension, number>>>>> = {
    "163cm": { length: 1.63 }, "169cm": { length: 1.69 }, "175cm": { length: 1.75 }, "180cm": { length: 1.8 },
  };
  export const REFERENCE = { tip: 0.129, waist: 0.098, tail: 0.12, stance: 0.02, tipLength: 0.2, tipRise: 0.06, tailLength: 0.12, tailRise: 0.03, endWidth: 0.05, endThickness: 0.008, camber: 0.005, contact: 0.04, soleLength: 0.305, bindingLength: 0.09, bindingWidth: 0.07, bindingHeight: 0.045, heelLift: 50, linearMass: 1.84 / 1.75 } as const;
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees" | "kg/m">> = {
    length: "m", thickness: "m", tip: "m", waist: "m", tail: "m", stance: "m", tipLength: "m", tipRise: "m", tailLength: "m", tailRise: "m", endWidth: "m", endThickness: "m", camber: "m", contact: "m", soleLength: "m", bindingLength: "m", bindingWidth: "m", bindingHeight: "m", heelLift: "degrees", linearMass: "kg/m", mass: "kg", flex: "m",
  };
  export const COLORS: Readonly<Record<"ski" | "binding", string>> = { ski: "#d6202b", binding: "#25282d" };
  const source = { type: "estimate" as const, reason: "alpine ski thickness range" };
  export const BANDS: Readonly<Record<"thickness", import("@automovie/interface").IAutoMovieModelBand>> = {
    thickness: AutoMovieArchetypeDraw.band("m", 0.015, 0.03, source),
  };
  export const CHOICES = { size: ["163cm", "169cm", "175cm", "180cm"] as const } as const;
  export interface IPartParams extends Readonly<Partial<Record<Shape | "length" | "thickness" | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly size?: Length; readonly colors?: Readonly<Partial<Record<"ski" | "binding", string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly { return declareSkiPart(params); }
}
