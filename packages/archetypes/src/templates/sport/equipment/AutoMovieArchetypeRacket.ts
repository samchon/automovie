import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareRacketPart } from "../../../internal/templates/sport-equipment/declareRacketPart";

/** A racket of tennis, badminton, squash, table tennis or padel. */
export namespace AutoMovieArchetypeRacket {
  export type Kind = "tennis" | "badminton" | "squash" | "tableTennis" | "padel";
  export type Build = "strung" | "blade" | "core";
  export type Throat = "split" | "shaft";
  export type Affordance = "grip" | "throat" | "face" | "sweetSpot";
  export type Dimension =
    | "thickness" | "neckRadius" | "rimWidth" | "length"
    | "headWidth" | "headLength" | "handleLength"
    | "gripDiameter" | "gripCircumference" | "mass"
    | "shoulderAngle" | "stringGauge" | "rubberThickness"
    | "holeDiameter" | "holePitch" | "mains" | "crosses" | "holeRings";
  export type Colors = Readonly<Partial<Record<
    "handle" | "throat" | "frame" | "strings" | "blade" | "frontRubber" | "backRubber" | "core",
    string
  >>>;
  export interface IParams extends Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    readonly colors?: Colors;
    readonly kind?: Kind;
    readonly build?: Build;
    readonly model?: "published" | "specimen";
    readonly throat?: Throat;
    readonly mains?: number;
    readonly crosses?: number;
    readonly holeRings?: number;
    readonly id?: string;
    readonly detail?: "low" | "high";
  }
  export type IResult = IAutoMovieModelDeclaration<Affordance, Dimension>;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    thickness: "m", rimWidth: "m", neckRadius: "m", length: "m",
    headWidth: "m", headLength: "m", handleLength: "m",
    gripDiameter: "m", gripCircumference: "m", mass: "kg",
    stringGauge: "m", shoulderAngle: "degrees", rubberThickness: "m",
    holeDiameter: "m", holePitch: "m", mains: "", crosses: "", holeRings: "",
  };
  export const MODELS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>> = {
    tennis: { headWidth: 0.269, headLength: 0.355 },
    badminton: {},
    squash: {},
    tableTennis: { headWidth: 0.15, headLength: 0.157 },
    padel: { mass: 0.36 },
  };
  export const REFERENCE: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>> = {
    tennis: { length: 0.685, headWidth: 0.26, headLength: 0.32, handleLength: 0.185, thickness: 0.024, gripDiameter: 0.032, mass: 0.3, neckRadius: 0.009, rimWidth: 0.011 },
    badminton: { length: 0.67, headWidth: 0.23, headLength: 0.28, handleLength: 0.2, thickness: 0.008, gripDiameter: 0.025, mass: 0.09 },
    squash: { length: 0.68, headWidth: 0.205, headLength: 0.265, handleLength: 0.19, thickness: 0.02, gripDiameter: 0.032, mass: 0.165 },
    tableTennis: { length: 0.26, headWidth: 0.15, headLength: 0.16, handleLength: 0.1, thickness: 0.01, gripDiameter: 0.026, mass: 0.17 },
    padel: { length: 0.45, headWidth: 0.26, headLength: 0.27, handleLength: 0.14, thickness: 0.038, gripDiameter: 0.032, mass: 0.36 },
  };
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = {
    tennis: {}, badminton: {}, squash: {}, tableTennis: {}, padel: {},
  };
  export const CHOICES = {
    kind: ["tennis", "badminton", "squash", "tableTennis", "padel"] as const,
  } as const;
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "mains" | "crosses" | "holeRings">, IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly kind?: Kind;
    readonly build?: Build;
    readonly throat?: Throat;
    readonly mains?: number;
    readonly crosses?: number;
    readonly holeRings?: number;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly colors?: Colors;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRacketPart(params);
  }
}
