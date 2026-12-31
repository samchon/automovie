import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMovieRigMaterial } from "@automovie/interface";

import { declareKendoDoPart } from "../../../internal/templates/sport-equipment/declareKendoDoPart";

/** The do, the breastplate of kendo armour. */
export namespace AutoMovieArchetypeKendoDo {
  export type Affordance = "wear" | "migiDo" | "hidariDo";
  export type Dimension = "width" | "height" | "depth" | "padThickness" | "plateHeight" | "wrap" | "chestArc" | "mass";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = {
    width: "m", height: "m", depth: "m", padThickness: "m", plateHeight: "m", wrap: "m", chestArc: "degrees", mass: "kg",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    width: 0.36, height: 0.4, depth: 0.06, mass: 1.2, padThickness: 0.02, plateHeight: 0.25, wrap: 0.16, chestArc: 110,
  };
  export const COLORS: Readonly<Record<"plate" | "pad", string>> = { plate: "#2b1d1a", pad: "#27304a" };
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly pressed?: IAutoMovieRigMaterial.IPressed;
    readonly colors?: Readonly<Partial<Record<"plate" | "pad", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKendoDoPart(params);
  }
}
