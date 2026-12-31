import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareSurfboardPart } from "../../../internal/templates/sport-equipment/declareSurfboardPart";
/** A surfboard with optional fins and rider contacts. */
export namespace AutoMovieArchetypeSurfboard {
  export type Model = "shortboard" | "longboard" | "specimen";
  export type Fins = "none" | "single" | "side" | "thruster";
  export type Dimension = "length" | "width" | "thickness" | "mass" | "finHeight" | "finInset" | "finBase" | "finThickness" | "finMass" | "palmAhead" | "palmSpacing" | "trunkLength" | "palmWidth" | "palmLength" | "frontFoot" | "rearFoot" | "footLength" | "proneBehind";
  export type Colored = "board" | "fins";
  export const COLORS: Readonly<Record<Colored, string>> = { board: "#045642", fins: "#970329" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = { length: "m", width: "m", thickness: "m", mass: "kg", finHeight: "m", finInset: "m", finBase: "m", finThickness: "m", finMass: "kg", palmAhead: "m", palmSpacing: "m", trunkLength: "m", palmWidth: "m", palmLength: "m", frontFoot: "m", rearFoot: "m", footLength: "m", proneBehind: "m" };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = { length: 2, width: 0.55, thickness: 0.07, mass: 3, finHeight: 0.12, finInset: 0.1, finBase: 0.1, finThickness: 0.008, finMass: 0.07, frontFoot: 0.36, rearFoot: 0.36, palmAhead: 0.3, palmSpacing: 0.3, proneBehind: 0.15 } as const;
  export const MODELS: Readonly<Record<Model, Readonly<Partial<Record<Dimension, number>>>>> = { shortboard: { length: 1.8, width: 0.5, thickness: 0.06 }, longboard: { length: 2.7, width: 0.6, thickness: 0.07 }, specimen: {} };
  export const CHOICES = { model: ["shortboard", "longboard", "specimen"] as const, fins: ["none", "single", "side", "thruster"] as const } as const;
  export const BANDS: Readonly<Partial<Record<Dimension, import("@automovie/interface").IAutoMovieModelBand>>> = {};
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly model?: Model; readonly fins?: Fins; readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    // Accepted legacy authored fields preserved in the public parameter surface.
    readonly deckLength?: IAutoMovieModelDeclaration.IExpression<string>; readonly deckWidth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly frontWidth?: IAutoMovieModelDeclaration.IExpression<string>; readonly rearWidth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly gauge?: IAutoMovieModelDeclaration.IExpression<string>; readonly tailWidth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly tailBlock?: IAutoMovieModelDeclaration.IExpression<string>; readonly tipWidth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly noseWidth?: IAutoMovieModelDeclaration.IExpression<string>; readonly tipThickness?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly gaugeThickness?: IAutoMovieModelDeclaration.IExpression<string>; readonly noseRise?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly noseRocker?: IAutoMovieModelDeclaration.IExpression<string>; readonly tailRise?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly tailRocker?: IAutoMovieModelDeclaration.IExpression<string>; readonly railRound?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly gaugeRound?: IAutoMovieModelDeclaration.IExpression<string>; readonly tipRound?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly finRoot?: IAutoMovieModelDeclaration.IExpression<string>; readonly finSweep?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly finTip?: IAutoMovieModelDeclaration.IExpression<string>; readonly sideFinInset?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly sideFinSpacing?: IAutoMovieModelDeclaration.IExpression<string>; readonly proneBehind?: IAutoMovieModelDeclaration.IExpression<string>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareSurfboardPart(params); }
}



