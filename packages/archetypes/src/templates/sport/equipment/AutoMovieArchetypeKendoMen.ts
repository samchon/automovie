import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMovieRigMaterial } from "@automovie/interface";

import { declareKendoMenPart } from "../../../internal/templates/sport-equipment/declareKendoMenPart";

/** The men, the helmet of kendo armour, with its grille, shoulder flaps and throat flap. */
export namespace AutoMovieArchetypeKendoMen {
  export type Affordance = "wear" | "men" | "tsuki" | "liftLeft" | "liftRight" | "throat";
  export type Dimension =
    | "width" | "height" | "depth" | "padThickness" | "crownHeight" | "grilleHeight"
    | "grilleBulge" | "barDiameter" | "throatWidth" | "throatSwing"
    | "shoulderLength" | "shoulderDepth" | "shoulderSpread" | "shoulderSwing" | "mass";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = {
    width: "m", height: "m", depth: "m", padThickness: "m", crownHeight: "m", grilleHeight: "m",
    grilleBulge: "m", barDiameter: "m", throatWidth: "m", throatSwing: "degrees",
    shoulderLength: "m", shoulderDepth: "m", shoulderSpread: "degrees", shoulderSwing: "degrees", mass: "kg",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    width: 0.24, height: 0.3, depth: 0.26, mass: 1.2, padThickness: 0.02,
    barDiameter: 0.005, throatSwing: 30, shoulderSpread: 35, shoulderSwing: 55,
  };
  export type Colored = "grille" | "pad";
  export const COLORS: Readonly<Record<Colored, string>> = { grille: "#a7abb0", pad: "#27304a" };
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly bars?: number;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly pressed?: IAutoMovieRigMaterial.IPressed;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKendoMenPart(params);
  }
}
