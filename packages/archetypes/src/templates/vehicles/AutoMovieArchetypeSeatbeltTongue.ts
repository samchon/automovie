import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareSeatbeltTonguePart } from "../../internal/templates/seatbeltTongue/declareSeatbeltTonguePart";

/** The metal tongue of a car's seat belt. */
export namespace AutoMovieArchetypeSeatbeltTongue {
  export type Affordance = "grip" | "mouth" | "tip";
  export type Dimension =
    | "width" | "thickness" | "slotWidth" | "slotHeight" | "slotRib"
    | "bladeWidth" | "bladeLength" | "gripHeight" | "gripThickness" | "mass";
  export type Colored = "plate" | "grip";
  export const COLORS: Readonly<Record<Colored, string>> = {
    plate: "#c9ccd1",
    grip: "#22262b",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", thickness: "m", slotWidth: "m", slotHeight: "m", slotRib: "m",
    bladeWidth: "m", bladeLength: "m", gripHeight: "m", gripThickness: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    width: 0.06, thickness: 0.0025, slotWidth: 0.048, slotHeight: 0.006, slotRib: 0.004,
    bladeWidth: 0.022, bladeLength: 0.02, gripHeight: 0.022, gripThickness: 0.012, mass: 0.05,
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSeatbeltTonguePart(params, { colors: COLORS, reference: REFERENCE });
  }
}