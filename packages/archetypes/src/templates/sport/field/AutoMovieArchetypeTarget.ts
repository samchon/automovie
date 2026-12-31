import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareTargetPart } from "../../../internal/templates/sport-field/declareTargetPart";

/** A dartboard or archery target on an optional stand facing +Z. */
export namespace AutoMovieArchetypeTarget {
  export type Kind = "dartboard" | "archery";
  export const KINDS: readonly Kind[] = ["dartboard", "archery"];
  export type Affordance = "face";
  export type Dimension =
    | "face" | "width" | "height" | "depth" | "layer" | "middle" | "mass";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    face: "m", width: "m", height: "m", depth: "m", layer: "m", middle: "m", mass: "kg",
  };
  export const REFERENCE = {
    dartboard: { face: 0.34, width: 0.451, height: 0.451, depth: 0.0131, layer: 0.025, middle: 1.73, mass: 4.99 },
    archery: { face: 1.22, width: 1.3, height: 1.45, depth: 0.3, layer: 0.001, middle: 1.3, mass: 20 },
  } as const;
  export interface IRing {
    readonly to: IAutoMovieModelDeclaration.IExpression<never>;
    readonly colors: readonly [Colored] | readonly [Colored, Colored];
  }
  export interface IForm {
    readonly name: string;
    readonly round: boolean;
    readonly sectors: number;
    readonly rings: readonly IRing[];
    readonly surround: boolean;
    readonly numbers: Readonly<{ readonly order: readonly number[]; readonly height: number; readonly advance: number; readonly wire: number }> | null;
    readonly stand: Readonly<{ readonly apart: number; readonly thick: number; readonly back: number; readonly ledge: number }> | null;
    readonly material: string;
  }
  const board = (radius: number): IRing["to"] => ({ operator: "/", left: radius, right: 0.17 });
  export const FORMS: Readonly<Record<Kind, IForm>> = {
    dartboard: {
      name: "dartboard", round: true, sectors: 20,
      rings: [
        { to: board(0.00635), colors: ["red"] },
        { to: board(0.0159), colors: ["green"] },
        { to: board(0.099), colors: ["dark", "light"] },
        { to: board(0.107), colors: ["red", "green"] },
        { to: board(0.162), colors: ["dark", "light"] },
        { to: 1, colors: ["red", "green"] },
      ],
      surround: true,
      numbers: { order: [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], height: 0.06, advance: 0.8, wire: 0.006 },
      stand: null, material: "composite",
    },
    archery: {
      name: "archery target", round: false, sectors: 0,
      rings: [{ to: 0.2, colors: ["gold"] }, { to: 0.4, colors: ["red"] }, { to: 0.6, colors: ["blue"] }, { to: 0.8, colors: ["black"] }, { to: 1, colors: ["white"] }],
      surround: false, numbers: null,
      stand: { apart: 0.7, thick: 0.05, back: 0.6, ledge: 0.04 }, material: "foam",
    },
  };
  export type Colored = "body" | "surround" | "numbers" | "dark" | "light" | "red" | "green" | "white" | "black" | "blue" | "gold" | "stand";
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#8d7a5a", surround: "#17181a", numbers: "#d5d8dc", dark: "#1d1d1d", light: "#e9dcb8",
    red: "#c4302b", green: "#1f7a46", white: "#f4f4f0", black: "#26282b", blue: "#3f9fd1",
    gold: "#f2c230", stand: "#9b7a4c",
  };
  export const CHOICES = { kind: KINDS } as const;

  export interface IPartParams {
    readonly kind?: Kind;
    readonly face?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly width?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly height?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly depth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly layer?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly middle?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly form?: Partial<IForm>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a dartboard or archery butt facing +Z with its scoring face exposed. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTargetPart(params);
  }
}
