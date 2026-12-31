import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareBoatPart } from "../../internal/templates/boat/declareBoatPart";

/** An open boat floating at its waterline with its bow toward +Z. */
export namespace AutoMovieArchetypeBoat {
  export type Kind = "rowboat" | "canoe" | "launch" | "own";
  export type Model = "discovery169" | "whitehallSkiff" | "thamesSkiff" | "launch";
  export type Affordance =
    | "bow" | "stern" | "inside" | "gunwale" | `thwart${number}`
    | `${"left" | "right"}${"Grip" | "Tip" | "Oarlock"}`;
  export type Dimension =
    | "length" | "beam" | "draft" | "depth" | "mass" | "seatHeight"
    | "oarLength" | "oarInboard" | "bladeLength" | "bladeWidth";
  export type Colored = "hull" | "rail" | "inside" | "oar";
  export const COLORS: Readonly<Record<Colored, string>> = {
    hull: "#2f6f9f", rail: "#b88a52", inside: "#c9a46d", oar: "#b08a55",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", beam: "m", draft: "m", depth: "m", mass: "kg", seatHeight: "m",
    oarLength: "m", oarInboard: "m", bladeLength: "m", bladeWidth: "m",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 4, beam: 1.4, draft: 0.15, depth: 0.5, mass: 80, seatHeight: 0.25,
    oarLength: 2.6, oarInboard: 0.6, bladeLength: 0.5, bladeWidth: 0.12,
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly kind?: Kind;
    readonly model?: Model;
    readonly oars?: "fitted" | "none";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBoatPart(params, { colors: COLORS, reference: REFERENCE });
  }
}