import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMovieRigMaterial } from "@automovie/interface";

import { declareKendoKotePart } from "../../../internal/templates/sport-equipment/declareKendoKotePart";

/** The kote, the padded gauntlet of kendo armour. */
export namespace AutoMovieArchetypeKendoKote {
  export type Affordance = "wear" | "kote" | "wrist";
  export type Dimension =
    | "width" | "height" | "depth" | "padThickness" | "cuffLength" | "cuffDiameter"
    | "wristBend" | "wearReach" | "strikeReach" | "thumbDiameter" | "thumbLength"
    | "thumbGap" | "thumbSpread" | "mass";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = {
    width: "m", height: "m", depth: "m", padThickness: "m", cuffLength: "m", cuffDiameter: "m",
    wristBend: "degrees", wearReach: "m", strikeReach: "m", thumbDiameter: "m", thumbLength: "m",
    thumbGap: "degrees", thumbSpread: "degrees", mass: "kg",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    width: 0.13, height: 0.3, depth: 0.1, mass: 0.25, padThickness: 0.015,
    wristBend: 30, thumbGap: 70, thumbSpread: 40,
  };
  export type Colored = "cuff" | "pad";
  export const COLORS: Readonly<Record<Colored, string>> = { cuff: "#6d4b2f", pad: "#27304a" };
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly hand?: "left" | "right";
    readonly pressed?: IAutoMovieRigMaterial.IPressed;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKendoKotePart(params);
  }
}
