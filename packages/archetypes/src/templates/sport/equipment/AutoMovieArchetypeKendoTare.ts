import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMovieRigMaterial } from "@automovie/interface";

import { declareKendoTarePart } from "../../../internal/templates/sport-equipment/declareKendoTarePart";

/** The tare, the waist guard of kendo armour. */
export namespace AutoMovieArchetypeKendoTare {
  export type Affordance =
    | "wear" | "wrapLeft" | "wrapRight" | "hangLeft" | "hangMiddle" | "hangRight"
    | "hangRearLeft" | "hangRearRight";
  export type Dimension =
    | "width" | "height" | "depth" | "padThickness" | "beltHeight" | "beltTurn"
    | "beltBend" | "flapWidth" | "flapSwing" | "rearFlapWidth" | "rearFlapHeight" | "mass";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = {
    width: "m", height: "m", depth: "m", padThickness: "m", beltHeight: "m", beltTurn: "degrees",
    beltBend: "degrees", flapWidth: "m", flapSwing: "degrees", rearFlapWidth: "m", rearFlapHeight: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    width: 0.4, height: 0.22, depth: 0.02, mass: 0.5, padThickness: 0.02,
    beltTurn: 25, beltBend: 30, flapSwing: 90,
  };
  export type Colored = "pad";
  export const COLORS: Readonly<Record<Colored, string>> = { pad: "#27304a" };
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly pressed?: IAutoMovieRigMaterial.IPressed;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKendoTarePart(params);
  }
}
