import { FIELD_GOAL_BANDS } from "../../../internal/templates/sport-field/FIELD_GOAL_BANDS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareFieldGoalPart } from "../../../internal/templates/sport-field/declareFieldGoalPart";

/** A field, court or ice goal facing +Z. */
export namespace AutoMovieArchetypeFieldGoal {
  export type Dimension = "bar" | "height" | "lean" | "mass" | "slope" | "width";
  export type Hem =
    | "hemCrossbar" | "hemCrest" | "hemFoot"
    | `hem${"Post" | "Top" | "Rear" | "Side"}${"Left" | "Right"}`;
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
  /** Measured netting that hangs limp from the frame hems and gives under a ball. */
  export interface IMesh extends Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> {
    readonly weight: number;
  }
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bar: "m", height: "m", lean: "m", mass: "kg", slope: "m", width: "m",
  };
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>> = FIELD_GOAL_BANDS;
  export const REFERENCE = {
    footballGoal: { mass: 100 },
    fieldHockeyGoal: { mass: 50 },
    iceHockeyGoal: { mass: 30, bar: 0.05 },
    lacrosseGoal: { mass: 20 },
    handballGoal: { mass: 30 },
  } as const;
  export const CHOICES = {
    kind: ["footballGoal", "fieldHockeyGoal", "iceHockeyGoal", "lacrosseGoal", "handballGoal"] as const,
  } as const;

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
