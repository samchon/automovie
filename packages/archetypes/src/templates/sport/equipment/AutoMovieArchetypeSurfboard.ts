import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareSurfboardPart } from "../../../internal/templates/sport-equipment/declareSurfboardPart";

/** A surfboard with optional fins and rider contacts. */
export namespace AutoMovieArchetypeSurfboard {
  export type Model = "5'10" | "6'0" | "6'2" | "specimen";
  export type Fins = "none" | "single" | "side" | "thruster";
  export type Dimension = "length" | "width" | "thickness" | "mass" | "deckLength" | "deckWidth" | "frontWidth" | "rearWidth" | "gauge" | "tailWidth" | "tailBlock" | "tipWidth" | "noseWidth" | "tipThickness" | "gaugeThickness" | "noseRise" | "noseRocker" | "tailRise" | "tailRocker" | "railRound" | "gaugeRound" | "tipRound" | "footLength" | "palmLength" | "palmWidth" | "trunkLength" | "palmAhead" | "palmSpacing" | "proneBehind" | "frontFoot" | "rearFoot" | "finHeight" | "finInset" | "finBase" | "finRoot" | "finThickness" | "finSweep" | "finTip" | "finMass" | "sideFinInset" | "sideFinSpacing";
  export type Colored = "board" | "fins";
  export const COLORS: Readonly<Record<Colored, string>> = { board: "#045642", fins: "#970329" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = {
    length: "m", width: "m", thickness: "m", mass: "kg", deckLength: "m", deckWidth: "m", frontWidth: "m", rearWidth: "m", gauge: "m", tailWidth: "m", tailBlock: "m", tipWidth: "m", noseWidth: "m", tipThickness: "m", gaugeThickness: "m", noseRise: "m", noseRocker: "m", tailRise: "m", tailRocker: "m", railRound: "m", gaugeRound: "m", tipRound: "m", footLength: "m", palmLength: "m", palmWidth: "m", trunkLength: "m", palmAhead: "m", palmSpacing: "m", proneBehind: "m", frontFoot: "m", rearFoot: "m", finHeight: "m", finInset: "m", finBase: "m", finRoot: "m", finThickness: "m", finSweep: "m", finTip: "m", finMass: "kg", sideFinInset: "m", sideFinSpacing: "m",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    length: 2, width: 0.55, thickness: 0.07, mass: 3, gauge: 0.3048, footLength: 0.15, finHeight: 0.115, finBase: 0.112, finTip: 0.03, finSweep: 0.09, finThickness: 0.006, finRoot: 0.006, finInset: 0.09, sideFinInset: 0.28, sideFinSpacing: 0.29, finMass: 0.06, frontFoot: 0.36, rearFoot: 0.36, palmAhead: 0.3, palmSpacing: 0.3, proneBehind: 0.15,
  };
  export const MODELS: Readonly<Record<Model, Readonly<Partial<Record<Dimension, number>>>>> = {
    "5'10": { length: 70 * 0.0254, width: 18.75 * 0.0254, thickness: 2.36 * 0.0254 },
    "6'0": { length: 72 * 0.0254, width: 19.18 * 0.0254, thickness: 2.4 * 0.0254 },
    "6'2": { length: 74 * 0.0254, width: 19.5 * 0.0254, thickness: 2.5 * 0.0254 },
    specimen: {},
  };
  export const CHOICES = { model: ["5'10", "6'0", "6'2", "specimen"] as const, fins: ["none", "single", "side", "thruster"] as const } as const;
  export const BANDS: Readonly<Partial<Record<Dimension, import("@automovie/interface").IAutoMovieModelBand>>> = {};
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly model?: Model;
    readonly fins?: Fins;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareSurfboardPart(params); }
}
