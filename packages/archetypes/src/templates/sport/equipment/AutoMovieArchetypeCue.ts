import type { IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCuePart } from "../../../internal/templates/sport-equipment/declareCuePart";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

/** Declares a pool cue of two pieces. */
export namespace AutoMovieArchetypeCue {
  export type Affordance = "butt" | "grip" | "tip";
  export type Shape = "length" | "buttLength" | "joint" | "collar" | "pin" | "taper" | "ferrule" | "leather";
  export type Dimension = Shape | "butt" | "tip" | "mass";
  export const REFERENCE: Readonly<Record<Shape, number>> = {
    length: 58 * AutoMovieArchetypeUnits.INCH,
    buttLength: 29 * AutoMovieArchetypeUnits.INCH,
    joint: 0.0215,
    collar: 0.02,
    pin: 0.008,
    taper: 0.3,
    ferrule: 0.019,
    leather: 0.006,
  };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = {
    length: "m", buttLength: "m", joint: "m", collar: "m", pin: "m",
    taper: "m", ferrule: "m", leather: "m", butt: "m", tip: "m", mass: "kg",
  };
  export type Butt = "standard" | "skinny" | "average";
  export const BUTTS: Readonly<Record<Butt, Readonly<Partial<Record<Dimension, number>>>>> = {
    standard: { butt: 0.03175 }, skinny: { butt: 0.030607 }, average: { butt: 0.032893 },
  };
  export type Shaft = "11.5mm" | "12mm" | "12.5mm" | "13mm";
  export const SHAFTS: Readonly<Record<Shaft, Readonly<Partial<Record<Dimension, number>>>>> = {
    "11.5mm": { tip: 0.0115 }, "12mm": { tip: 0.012 }, "12.5mm": { tip: 0.0125 }, "13mm": { tip: 0.013 },
  };
  export type Colored = "butt" | "joint" | "pin" | "shaft" | "ferrule" | "tip";
  export const COLORS: Readonly<Record<Colored, string>> = {
    butt: "#3b2414", joint: "#b9bcc2", pin: "#d5b45a", shaft: "#e8d8b8", ferrule: "#f3efe4", tip: "#3d5a86",
  };
  const weightSource = {
    type: "web" as const,
    title: "McDermott FAQ",
    address: "https://www.mcdermottcue.com/faq.php",
    reads: "18 to 21 oz",
  } as const;
  export const BANDS: Readonly<Partial<Record<Exclude<Dimension, "butt" | "tip">, IAutoMovieModelBand>>> = {
    mass: AutoMovieArchetypeDraw.band("kg", 18 * AutoMovieArchetypeUnits.OUNCE, 21 * AutoMovieArchetypeUnits.OUNCE, weightSource),
  };
  export const CHOICES = {
    buttSize: ["standard", "skinny", "average"] as const,
    shaft: ["11.5mm", "12mm", "12.5mm", "13mm"] as const,
  } as const;
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly buttSize?: Butt;
    readonly shaft?: Shaft;
    readonly piece?: "whole" | "butt" | "shaft";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCuePart(params);
  }
}
