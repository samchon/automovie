import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareIceSkatePart } from "../../../internal/templates/sport-equipment/declareIceSkatePart";
/** An ice skate. */
export namespace AutoMovieArchetypeIceSkate {
  export type Affordance = "boot" | "blade" | "leftEdge" | "rightEdge" | "ankle";
  export type Shape = "foot" | "blade" | "wall" | "quarter" | "cuffLength" | "cuffWidth" | "toe" | "flex" | "holderLength" | "holderWidth" | "holderSpacing" | "hollow" | "rocker";
  export type Dimension = Shape | "width" | "sole" | "collar" | "holder" | "steel" | "thickness" | "mass" | "grind" | "rise";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = { foot: "m", blade: "m", wall: "m", quarter: "m", cuffLength: "m", cuffWidth: "m", toe: "m", flex: "degrees", holderLength: "m", holderWidth: "m", holderSpacing: "m", hollow: "m", rocker: "m", width: "m", sole: "m", collar: "m", holder: "m", steel: "m", thickness: "m", mass: "kg", grind: "m", rise: "m" };
  export const REFERENCE = { foot: 0.28, blade: 0.3, wall: 0.004, quarter: 0.08, cuffLength: 0.12, cuffWidth: 0.09, toe: 0.05, flex: 15, holderLength: 0.06, holderWidth: 0.025, holderSpacing: 0.16, hollow: 0.012, rocker: 3, width: 0.09, sole: 0.02, collar: 0.12, holder: 0.05, steel: 0.03, thickness: 0.004, mass: 0.7 } as const;
  export const COLORS: Readonly<Record<"boot" | "toeCap" | "ankleShell" | "runner" | "edges" | "holders", string>> = { boot: "#182432", toeCap: "#10161d", ankleShell: "#273645", runner: "#adb8c0", edges: "#c9d2d9", holders: "#ecf0ee" };
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "grind" | "rise"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly colors?: Readonly<Partial<Record<"boot" | "toeCap" | "ankleShell" | "runner" | "edges" | "holders", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareIceSkatePart(params); }
}

