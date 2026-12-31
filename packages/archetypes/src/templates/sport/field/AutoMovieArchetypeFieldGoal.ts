import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareFieldGoalPart } from "../../../internal/templates/sport-field/declareFieldGoalPart";

/** A field, court or ice goal facing +Z. */
export namespace AutoMovieArchetypeFieldGoal {
  export type Dimension = "bar" | "height" | "lean" | "mass" | "slope" | "width";
  export type Hem = "hemCrossbar" | "hemCrest" | "hemFoot" | "hemPostLeft" | "hemPostRight" | "hemTopLeft" | "hemTopRight" | "hemRearLeft" | "hemRearRight" | "hemSideLeft" | "hemSideRight";
  export type Affordance = "crossbar" | "leftPost" | "rightPost" | "mouth" | Hem;
  export type Kind = "footballGoal" | "fieldHockeyGoal" | "iceHockeyGoal" | "lacrosseGoal" | "handballGoal";
  export type Colored = "frame" | "stay" | "net";
  export interface IPocket {
    readonly base: number;
    readonly crest: number;
    readonly twine: number;
    readonly stay: number;
    readonly pitch: number;
  }
  export interface IFrame {
    readonly section: "round" | "square";
    readonly color: string;
    readonly pocket: IPocket;
  }
  export interface IMesh {
    readonly pitch: number;
  }
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bar: "m", height: "m", lean: "m", mass: "kg", slope: "m", width: "m",
  };
  export const REFERENCE = { width: 7.32, height: 2.44, bar: 0.05, mass: 100 } as const;
  export const CHOICES = { kind: ["footballGoal", "fieldHockeyGoal", "iceHockeyGoal", "lacrosseGoal", "handballGoal"] as const } as const;

  export interface IPartParams {
    readonly kind?: Kind;
    readonly width?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly height?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly bar?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly section?: "round" | "square";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly pocket?: Readonly<Partial<IPocket>> | null;
    readonly mesh?: IMesh;
    readonly hemEdges?: boolean;
  }

  /** Declare a goal frame in the XY plane facing +Z. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFieldGoalPart(params);
  }
}
