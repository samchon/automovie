import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareDoubleScullPart } from "../../internal/templates/doubleScull/declareDoubleScullPart";

/** A racing shell for two rowers with two sculls each. */
export namespace AutoMovieArchetypeDoubleScull {
  export type Affordance =
    | `${"bow" | "stroke"}${"Seat" | "Slide"}`
    | `${"bow" | "stroke"}${"Left" | "Right"}${"Foot" | "Grip" | "Tip" | "Sweep"}`;
  export type Dimension =
    | "length" | "beam" | "draft" | "depth" | "mass" | "seatHeight" | "slideTravel"
    | "oarLength" | "oarInboard" | "bladeLength" | "bladeWidth";
  export type Colored = "hull" | "deck" | "carbon" | "board";
  export const COLORS: Readonly<Record<Colored, string>> = {
    hull: "#f2f4f6", deck: "#cfd4d9", carbon: "#26292d", board: "#d8b26e",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", beam: "m", draft: "m", depth: "m", mass: "kg", seatHeight: "m",
    slideTravel: "m", oarLength: "m", oarInboard: "m", bladeLength: "m", bladeWidth: "m",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 8.2, beam: 0.36, draft: 0.1, depth: 0.18, mass: 58, seatHeight: 0.18,
    slideTravel: 0.48, oarLength: 2.98, oarInboard: 0.88, bladeLength: 0.46, bladeWidth: 0.22,
  };
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDoubleScullPart(params, { colors: COLORS, reference: REFERENCE });
  }
}