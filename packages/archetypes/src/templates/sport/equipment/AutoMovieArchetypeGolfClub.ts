import { GOLF_CLUB_REFERENCE } from "../../../internal/templates/sport-equipment/GOLF_CLUB_REFERENCE";
import { GOLF_CLUB_BANDS } from "../../../internal/templates/sport-equipment/GOLF_CLUB_BANDS";
import type { IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareGolfClubPart } from "../../../internal/templates/sport-equipment/declareGolfClubPart";

/** A golf club: a driver, an iron or a putter. */
export namespace AutoMovieArchetypeGolfClub {
  export type Kind = "driver" | "iron" | "putter";
  export type Affordance = "grip" | "primaryGrip" | "supportGrip" | "face" | "head";
  export type Shape = "length" | "loft" | "lie" | "hoselDiameter" | "hoselLength";
  export type Derived = "lean" | "loftRest" | "faceRise" | "faceRun" | "setback";
  export type Dimension =
    | Shape | Derived | "headWidth" | "headDepth" | "headHeight"
    | "shaftDiameter" | "gripDiameter" | "gripLength" | "mass";
  export const REFERENCE = GOLF_CLUB_REFERENCE;
  export type Colored = "head" | "shaft" | "grip";
  export const COLORS: Readonly<Record<Colored, string>> = { head: "#b8bcc2", shaft: "#8a8d91", grip: "#1d1f22" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = {
    length: "m", loft: "degrees", lie: "degrees", hoselDiameter: "m", hoselLength: "m",
    headWidth: "m", headDepth: "m", headHeight: "m", shaftDiameter: "m", gripDiameter: "m", gripLength: "m",
    mass: "kg", lean: "degrees", loftRest: "degrees", faceRise: "m", faceRun: "m", setback: "m",
  };

  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = GOLF_CLUB_BANDS;
  export const CHOICES = { kind: ["driver", "iron", "putter"] as const } as const;
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, Derived | "mass"> | "massKg" | "headKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly kind?: Kind;
    readonly back?: "upright" | "leaning";
    readonly hand?: "right" | "left";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareGolfClubPart(params);
  }
}
