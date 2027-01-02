import { SKI_REFERENCE } from "../../../internal/templates/sport-equipment/SKI_REFERENCE";
import { SKI_BANDS } from "../../../internal/templates/sport-equipment/SKI_BANDS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareSkiPart } from "../../../internal/templates/sport-equipment/declareSkiPart";

/** A ski. */
export namespace AutoMovieArchetypeSki {
  export type Shape = "tip" | "waist" | "tail" | "stance" | "tipLength" | "tipRise" | "tailLength" | "tailRise" | "endWidth" | "endThickness" | "camber" | "contact" | "soleLength" | "bindingLength" | "bindingWidth" | "bindingHeight" | "heelLift" | "linearMass";
  export type Dimension = Shape | "length" | "thickness" | "mass" | "flex";
  export type Affordance = "leftEdge" | "rest" | "rightEdge" | "stance" | "heelLift" | "bindingRelease" | `binding${number}`;
  export type Length = "163cm" | "169cm" | "175cm" | "180cm" | "specimen";
  export const LENGTHS: Readonly<Record<Exclude<Length, "specimen">, Readonly<Partial<Record<Dimension, number>>>>> = {
    "163cm": { length: 1.63 }, "169cm": { length: 1.69 }, "175cm": { length: 1.75 }, "180cm": { length: 1.8 },
  };
  export const REFERENCE = SKI_REFERENCE;
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees" | "kg/m">> = {
    length: "m", thickness: "m", tip: "m", waist: "m", tail: "m", stance: "m", tipLength: "m", tipRise: "m", tailLength: "m", tailRise: "m", endWidth: "m", endThickness: "m", camber: "m", contact: "m", soleLength: "m", bindingLength: "m", bindingWidth: "m", bindingHeight: "m", heelLift: "degrees", linearMass: "kg/m", mass: "kg", flex: "m",
  };
  export const COLORS: Readonly<Record<"ski" | "binding", string>> = { ski: "#d6202b", binding: "#25282d" };

  export const BANDS: Readonly<Record<"thickness", import("@automovie/interface").IAutoMovieModelBand>> = SKI_BANDS;
  export const CHOICES = { size: ["163cm", "169cm", "175cm", "180cm"] as const } as const;
  export interface IPartParams extends Readonly<Partial<Record<Shape | "length" | "thickness" | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly size?: Length; readonly colors?: Readonly<Partial<Record<"ski" | "binding", string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly { return declareSkiPart(params); }
}
