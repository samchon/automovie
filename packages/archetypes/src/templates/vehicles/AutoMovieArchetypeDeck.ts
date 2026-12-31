import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareDeckPart } from "../../internal/templates/deck/declareDeckPart";

/** A stretch of a ship's open weather deck between its guardrails. */
export namespace AutoMovieArchetypeDeck {
  export type Affordance = "top" | "leftRail" | "rightRail";
  export type Dimension = "length" | "beam" | "plate" | "height" | "toprail" | "rail";
  export type Colored = "plate" | "guard";
  export const COLORS: Readonly<Record<Colored, string>> = {
    plate: "#5b6470",
    guard: "#c9d1d9",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", beam: "m", plate: "m", height: "m", toprail: "m", rail: "m",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 3, beam: 2, plate: 0.02, height: 0.983, toprail: 0.034, rail: 0.019,
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDeckPart(params, { colors: COLORS, reference: REFERENCE });
  }
}