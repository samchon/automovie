import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import { declareJumpPitPart } from "../../../internal/templates/sport-field/declareJumpPitPart";

/** A take-off board and sand landing pit for jumping events. */
export namespace AutoMovieArchetypeJumpPit {
  export type Kind = "longJump" | "tripleJump";
  export type Affordance = "board" | "sand";
  export type Dimension =
    | "boardLength" | "boardWidth" | "boardDepth" | "gap" | "reach" | "width"
    | "sandDepth" | "mass";
  export const REFERENCE: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>> = {
    longJump: { boardLength: 1.22, boardWidth: 0.2, boardDepth: 0.05, gap: 1, reach: 10, width: 1.5, sandDepth: 0.3, mass: 10 },
    tripleJump: { boardLength: 1.22, boardWidth: 0.2, boardDepth: 0.05, gap: 1, reach: 22, width: 1.5, sandDepth: 0.3, mass: 10 },
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    boardLength: "m", boardWidth: "m", boardDepth: "m", gap: "m", reach: "m",
    width: "m", sandDepth: "m", mass: "kg",
  };
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    longJump: {}, tripleJump: {},
  };
  export const CHOICES = { kind: ["longJump", "tripleJump"] as const } as const;

  export interface IPartParams {
    readonly kind?: Kind;
    readonly boardLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly boardWidth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly boardDepth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly gap?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly reach?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly width?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly sandDepth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly pressed?: IAutoMovieRigMaterial.IPressed;
    readonly colors?: Readonly<Partial<Record<"board" | "sand", string>>>;
  }

  /** Declare a take-off board and sand pit with its top at y = 0. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareJumpPitPart(params);
  }
}
