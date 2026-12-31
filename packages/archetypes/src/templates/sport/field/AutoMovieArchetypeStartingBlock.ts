import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareStartingBlockPart } from "../../../internal/templates/sport-field/declareStartingBlockPart";

/** Track starting blocks on a pinned rail with sliding foot plates. */
export namespace AutoMovieArchetypeStartingBlock {
  export type Model = "PBS-01" | "PBS15-02-W" | "specimen";
  export const MODELS = {
    "PBS-01": { rail: 0.075, railLength: 0.85, plateWidth: 0.115, plateHeight: 0.19, mass: 7.7 },
    "PBS15-02-W": { rail: 0.08, railLength: 0.908, plateWidth: 0.13, plateHeight: 0.245, mass: 5.4 },
  } as const;
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    coverThickness: 0.006, clampLength: 0.06, clampHeight: 0.04,
    spikeLength: 0.009, spikeDiameter: 0.004, setback: 0.1, spacing: 0.25,
    angle: 25, rearAngle: 25, mass: 7.7,
  };
  export type Affordance = "front" | "rear" | "frontSlide" | "rearSlide";
  export type Dimension =
    | "rail" | "railLength" | "railHeight" | "plateWidth" | "plateHeight" | "plateThickness"
    | "coverThickness" | "clampLength" | "clampHeight" | "setback" | "spacing" | "angle"
    | "rearAngle" | "spikeLength" | "spikeDiameter" | "mass";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    rail: "m", railLength: "m", railHeight: "m", plateWidth: "m", plateHeight: "m",
    plateThickness: "m", coverThickness: "m", clampLength: "m", clampHeight: "m",
    setback: "m", spacing: "m", angle: "degrees", rearAngle: "degrees", spikeLength: "m",
    spikeDiameter: "m", mass: "kg",
  };
  export type Setting = "setback" | "spacing" | "angle" | "rearAngle";
  export const CHOICES = { model: ["PBS-01", "PBS15-02-W"] as const } as const;

  export interface IPartParams {
    readonly model?: Exclude<Model, "specimen">;
    readonly frontFoot?: "left" | "right";
    readonly spikes?: number;
    readonly rail?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly railLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly railHeight?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly plateWidth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly plateHeight?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly plateThickness?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly coverThickness?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly clampLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly clampHeight?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly setback?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly spacing?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly angle?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly rearAngle?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly spikeLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly spikeDiameter?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly colors?: Readonly<Partial<Record<"rail" | "fitting" | "plate" | "cover", string>>>;
  }

  /** Declare starting blocks on their rail with sliding front and rear clamps. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareStartingBlockPart(params);
  }
}
