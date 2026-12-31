import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareRunnerSledPart } from "../../../internal/templates/sport-equipment/declareRunnerSledPart";
/** A runner sled. */
export namespace AutoMovieArchetypeRunnerSled {
  export type Affordance = "leftFoot" | "leftRail" | "rightFoot" | "rightRail" | "top" | "steering";
  export type Listed = "length" | "width" | "height" | "mass";
  export type Shape = "kneeInset" | "steer";
  export type Authored = "rail" | "deck";
  export type Dimension = Listed | Shape | Authored;
  export type Model = "standard";
  export const MODELS: Readonly<Record<Model, Readonly<Partial<Record<Dimension, number>>>>> = { standard: { length: 1.2, width: 0.45 } };
  export const COLORS: Readonly<Record<"runners" | "wood", string>> = { runners: "#b3261e", wood: "#d8b98a" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = { length: "m", width: "m", height: "m", mass: "kg", kneeInset: "m", steer: "m", rail: "m", deck: "m" };
  export const REFERENCE = { length: 1.2, width: 0.45, height: 0.12, mass: 12, kneeInset: 0.1, steer: 0.2, rail: 0.05, deck: 0.02 } as const;
  export const CHOICES = { model: ["standard"] as const } as const;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly model?: Model; readonly colors?: Readonly<Partial<Record<"runners" | "wood", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareRunnerSledPart(params); }
}
