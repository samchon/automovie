import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareKendoTarePart } from "../../../internal/templates/sport-equipment/declareKendoTarePart";
/** A kendo tare waist guard. */
export namespace AutoMovieArchetypeKendoTare {
  export type Affordance = "wear" | "hangMiddle";
  export type Dimension = "width" | "height" | "depth" | "flapWidth" | "padThickness" | "beltTurn" | "mass";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = { width: "m", height: "m", depth: "m", flapWidth: "m", padThickness: "m", beltTurn: "degrees", mass: "kg" };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = { width: 0.4, height: 0.22, depth: 0.02, flapWidth: 0.2, padThickness: 0.02, beltTurn: 0, mass: 0.5 };
  export const COLORS: Readonly<Record<"pad", string>> = { pad: "#27304a" };
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly pressed?: unknown; readonly colors?: Readonly<Partial<Record<"pad", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareKendoTarePart(params); }
}
