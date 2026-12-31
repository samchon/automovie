import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareGolfClubPart } from "../../../internal/templates/sport-equipment/declareGolfClubPart";

/** A golf club: a driver, an iron or a putter. */
export namespace AutoMovieArchetypeGolfClub {
  export type Kind = "driver" | "iron" | "putter";
  export type Affordance = "grip" | "primaryGrip" | "supportGrip" | "face" | "head";
  export type Shape = "length" | "loft" | "lie" | "hoselDiameter" | "hoselLength";
  export type Derived = "lean" | "loftRest" | "faceRise" | "faceRun" | "setback";
  export type Dimension = Shape | Derived | "headWidth" | "headDepth" | "headHeight" | "shaftDiameter" | "gripDiameter" | "gripLength" | "mass";
  export const REFERENCE = {
    driver: { length: 1.1176, loft: 10.5, lie: 58, hoselDiameter: 0.015, hoselLength: 0.04, headWidth: 0.11, headDepth: 0.1, headHeight: 0.06, shaftDiameter: 0.013, gripLength: 0.2667, gripDiameter: 0.024, mass: 0.29 },
    iron: { length: 0.95, loft: 34, lie: 62, hoselDiameter: 0.015, hoselLength: 0.03, headWidth: 0.075, headDepth: 0.02, headHeight: 0.05, shaftDiameter: 0.013, gripLength: 0.2667, gripDiameter: 0.024, mass: 0.4 },
    putter: { length: 0.88, loft: 3, lie: 70, hoselDiameter: 0.012, hoselLength: 0.02, headWidth: 0.1, headDepth: 0.025, headHeight: 0.03, shaftDiameter: 0.013, gripLength: 0.2667, gripDiameter: 0.024, mass: 0.5 },
  } as const;
  export type Colored = "head" | "shaft" | "grip";
  export const COLORS: Readonly<Record<Colored, string>> = { head: "#b8bcc2", shaft: "#8a8d91", grip: "#1d1f22" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = {
    length: "m", loft: "degrees", lie: "degrees", hoselDiameter: "m", hoselLength: "m", headWidth: "m", headDepth: "m", headHeight: "m", shaftDiameter: "m", gripDiameter: "m", gripLength: "m", mass: "kg", lean: "degrees", loftRest: "degrees", faceRise: "m", faceRun: "m", setback: "m",
  };
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, import("@automovie/interface").IAutoMovieModelBand>>>>> = { driver: {}, iron: {}, putter: {} };
  export const CHOICES = { kind: ["driver", "iron", "putter"] as const } as const;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, Derived | "mass"> | "massKg" | "headKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly kind?: Kind; readonly back?: "upright" | "leaning"; readonly hand?: "right" | "left"; readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareGolfClubPart(params); }
}
