import type { IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareGolfClubPart } from "../../../internal/templates/sport-equipment/declareGolfClubPart";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

/** A golf club: a driver, an iron or a putter. */
export namespace AutoMovieArchetypeGolfClub {
  export type Kind = "driver" | "iron" | "putter";
  export type Affordance = "grip" | "primaryGrip" | "supportGrip" | "face" | "head";
  export type Shape = "length" | "loft" | "lie" | "hoselDiameter" | "hoselLength";
  export type Derived = "lean" | "loftRest" | "faceRise" | "faceRun" | "setback";
  export type Dimension =
    | Shape | Derived | "headWidth" | "headDepth" | "headHeight"
    | "shaftDiameter" | "gripDiameter" | "gripLength" | "mass";
  export const REFERENCE = {
    driver: { length: 45.75 * AutoMovieArchetypeUnits.INCH, loft: 10.5, lie: 90, hoselDiameter: 0.0155, hoselLength: 0.02, headWidth: 0.11, headDepth: 0.1, headHeight: 0.06, shaftDiameter: 0.013, gripLength: 0.2667, gripDiameter: 0.024, mass: 0.29 },
    iron: { length: 37 * AutoMovieArchetypeUnits.INCH, loft: 30, lie: 90, hoselDiameter: 0.0155, hoselLength: 0.05, headWidth: 0.075, headDepth: 0.02, headHeight: 0.05, shaftDiameter: 0.013, gripLength: 0.2667, gripDiameter: 0.024, mass: 0.4 },
    putter: { length: 34 * AutoMovieArchetypeUnits.INCH, loft: 3, lie: 90, hoselDiameter: 0.0155, hoselLength: 0.03, headWidth: 0.1, headDepth: 0.025, headHeight: 0.03, shaftDiameter: 0.013, gripLength: 0.2667, gripDiameter: 0.024, mass: 0.5 },
  } as const;
  export type Colored = "head" | "shaft" | "grip";
  export const COLORS: Readonly<Record<Colored, string>> = { head: "#b8bcc2", shaft: "#8a8d91", grip: "#1d1f22" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = {
    length: "m", loft: "degrees", lie: "degrees", hoselDiameter: "m", hoselLength: "m",
    headWidth: "m", headDepth: "m", headHeight: "m", shaftDiameter: "m", gripDiameter: "m", gripLength: "m",
    mass: "kg", lean: "degrees", loftRest: "degrees", faceRise: "m", faceRun: "m", setback: "m",
  };
  const driverSource = { type: "web" as const, title: "PING G440 MAX driver", address: "https://ping.com/clubs/drivers/g440-max", reads: "standard 45 1/2 and 46 in by shaft" } as const;
  const putterSource = { type: "web" as const, title: "PING putters", address: "https://ping.com/en-us/golf-clubs/putters/2024-2023-anser-d-putter", reads: "standard 33 to 35 in" } as const;
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    driver: { length: AutoMovieArchetypeDraw.band("m", 45.5 * AutoMovieArchetypeUnits.INCH, 46 * AutoMovieArchetypeUnits.INCH, driverSource) },
    iron: {},
    putter: { length: AutoMovieArchetypeDraw.band("m", 33 * AutoMovieArchetypeUnits.INCH, 35 * AutoMovieArchetypeUnits.INCH, putterSource) },
  };
  export const CHOICES = { kind: ["driver", "iron", "putter"] as const } as const;
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, Derived | "mass"> | "massKg" | "headKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly kind?: Kind;
    readonly back?: "upright" | "leaning";
    readonly hand?: "right" | "left";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGolfClubPart(params);
  }
}
