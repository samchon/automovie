import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareRacketPart } from "../../../internal/templates/sport-equipment/declareRacketPart";
/** A racket of tennis, badminton, squash, table tennis or padel. */
export namespace AutoMovieArchetypeRacket {
  export type Kind = "tennis" | "badminton" | "squash" | "tableTennis" | "padel";
  export type Build = "strung" | "blade" | "core";
  export type Throat = "split" | "shaft";
  export type Affordance = "grip" | "throat" | "face" | "sweetSpot";
  export type Dimension = "thickness" | "neckRadius" | "rimWidth" | "length" | "headWidth" | "headLength" | "handleLength" | "gripDiameter" | "gripCircumference" | "stringGauge" | "mass";
  export interface IParams { readonly kind?: Kind; readonly build?: Build; readonly throat?: Throat; readonly mains?: number; readonly crosses?: number; readonly holeRings?: number; readonly colors?: Readonly<Partial<Record<"handle" | "frame" | "strings" | "throat" | "rubber" | "core", string>>> }
  export const UNITS: Readonly<Record<Exclude<Dimension, "stringGauge">, "m" | "kg">> = { thickness: "m", neckRadius: "m", rimWidth: "m", length: "m", headWidth: "m", headLength: "m", handleLength: "m", gripDiameter: "m", gripCircumference: "m", mass: "kg" };
  export const REFERENCE: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>> = { tennis: { length: 0.685, headWidth: 0.26, headLength: 0.32, handleLength: 0.185, thickness: 0.024, gripDiameter: 0.032, mass: 0.3 }, badminton: { length: 0.67, headWidth: 0.23, headLength: 0.28, handleLength: 0.2, thickness: 0.008, gripDiameter: 0.025, mass: 0.09 }, squash: { length: 0.68, headWidth: 0.205, headLength: 0.265, handleLength: 0.19, thickness: 0.02, gripDiameter: 0.032, mass: 0.165 }, tableTennis: { length: 0.26, headWidth: 0.15, headLength: 0.16, handleLength: 0.1, thickness: 0.01, gripDiameter: 0.026, mass: 0.17 }, padel: { length: 0.45, headWidth: 0.26, headLength: 0.27, handleLength: 0.14, thickness: 0.038, gripDiameter: 0.032, mass: 0.36 } };
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, import("@automovie/interface").IAutoMovieModelBand>>>>> = { tennis: {}, badminton: {}, squash: {}, tableTennis: {}, padel: {} };
  export const CHOICES = { kind: ["tennis", "badminton", "squash", "tableTennis", "padel"] as const } as const;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>>, IParams {
    readonly kind?: Kind; readonly build?: Build; readonly throat?: Throat; readonly mains?: number; readonly crosses?: number; readonly holeRings?: number; readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareRacketPart(params); }
}
