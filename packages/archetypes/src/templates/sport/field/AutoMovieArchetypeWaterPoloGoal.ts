import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareWaterPoloGoalPart } from "../../../internal/templates/sport-field/declareWaterPoloGoalPart";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const WATER_POLO_GOAL_RULES_SOURCE = {
  type: "web",
  title: "World Aquatics Competition Regulations, Part 6 — Water Polo Rules, WP 1.7",
  address: "https://resources.fina.org/fina/document/2023/12/06/28a74a7d-4e7b-46b9-b9b9-504eb8a316f1/Competition-Regulations-version-from-2023.pdf",
} as const;

/** A floating water polo goal at the waterline facing +Z. */
export namespace AutoMovieArchetypeWaterPoloGoal {
  export type Affordance = "mouth" | "hemCrossbar" | "hemRail" | "hemPostLeft" | "hemPostRight" | "hemTopLeft" | "hemTopRight" | "hemRearLeft" | "hemRearRight";
  export type Hem = Exclude<Affordance, "mouth">;
  export type Dimension =
    | "width" | "height" | "bar" | "depth" | "mass" | "drop" | "run" | "slope";
  /** Measured netting that hangs limp from the frame hems and gives under a ball. */
  export interface IMesh extends Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> {
    readonly weight: number;
    readonly pitch: number;
  }
  export interface IBuild {
    readonly rows: number;
    readonly columns: number;
    readonly rear: number;
    readonly float: Readonly<Record<"width" | "height" | "out" | "sink", number>>;
    readonly stay: Readonly<Record<"radius" | "foot", number>>;
    readonly cord: number;
  }
  export const BUILD: Readonly<IBuild> = {
    rows: 8, columns: 23, rear: 0.66,
    float: { width: 0.14, height: 0.13, out: 0.11, sink: 0.03 },
    stay: { radius: 0.017, foot: 0.03 },
    cord: 0.003,
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", height: "m", bar: "m", depth: "m", mass: "kg", drop: "m", run: "m", slope: "m",
  };
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = {
    width: AutoMovieArchetypeDraw.value("m", 3, WATER_POLO_GOAL_RULES_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 0.9, WATER_POLO_GOAL_RULES_SOURCE),
    bar: AutoMovieArchetypeDraw.value("m", 0.075, WATER_POLO_GOAL_RULES_SOURCE),
  };
  export const REFERENCE = { depth: 0.55, mass: 35 } as const;

  export interface IPartParams {
    readonly width?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly height?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly bar?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly depth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly build?: Readonly<Partial<IBuild>>;
    readonly hemEdges?: boolean;
    readonly mesh?: IMesh;
    readonly colors?: Readonly<Partial<Record<"frame" | "net", string>>>;
  }

  /** Declare a floating water polo goal with posts, floats, frame and net panels. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareWaterPoloGoalPart(params);
  }
}
