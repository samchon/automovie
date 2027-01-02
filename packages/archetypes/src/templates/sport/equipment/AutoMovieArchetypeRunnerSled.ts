import { RUNNER_SLED_MODELS } from "../../../internal/templates/sport-equipment/RUNNER_SLED_MODELS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareRunnerSledPart } from "../../../internal/templates/sport-equipment/declareRunnerSledPart";

/** A runner sled. */
export namespace AutoMovieArchetypeRunnerSled {
  export type Affordance = "leftFoot" | "leftRail" | "rightFoot" | "rightRail" | "top" | "steering";
  export type Listed = "length" | "width" | "height" | "mass";
  export type Shape = "kneeInset" | "steer";
  export type Authored = "barDepth" | "deckThickness" | "inset" | "kneeLength" | "nose" | "runnerWidth" | "runnerHeight" | "seat";
  export type Dimension = Listed | Shape | Authored;
  export type Model = "flexibleFlyer54" | "flexibleFlyer48" | "flexibleFlyer60" | "specimen";
  export const MODELS: Readonly<Record<Exclude<Model, "specimen">, Readonly<Record<Listed, number>>>> = RUNNER_SLED_MODELS;
  export const REFERENCE = { kneeInset: 0.17, steer: 5, barDepth: 0.05, deckThickness: 0.02, inset: 0.05, kneeLength: 0.03, nose: 0.18, runnerWidth: 0.012, runnerHeight: 0.025, seat: 0.2 } as const;
  export const COLORS: Readonly<Record<"runners" | "wood", string>> = { runners: "#b3261e", wood: "#d8b98a" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = { length: "m", width: "m", height: "m", mass: "kg", kneeInset: "m", steer: "degrees", barDepth: "m", deckThickness: "m", inset: "m", kneeLength: "m", nose: "m", runnerWidth: "m", runnerHeight: "m", seat: "m" };
  export const CHOICES = { model: ["flexibleFlyer54", "flexibleFlyer48", "flexibleFlyer60"] as const } as const;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly model?: Model;
    readonly colors?: Readonly<Partial<Record<"runners" | "wood", string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly { return declareRunnerSledPart(params); }
}
