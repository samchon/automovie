import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareDraggedPart } from "../../internal/templates/dragged/declareDraggedPart";

/** A load drawn along the ground by a horse, such as a plough, harrow, log or sledge. */
export namespace AutoMovieArchetypeDragged {
  export type Kind = "plough" | "harrow" | "log" | "sledge";
  export type Affordance = "coupling" | "leftGrip" | "rightGrip" | "share" | "inside";
  export type Dimension = "length" | "width" | "height" | "mass" | "bedLength" | "handleHeight" | "handleSpread";
  export type Colored = "metal" | "wood";
  export const COLORS: Readonly<Record<Colored, string>> = { metal: "#6c7075", wood: "#8d6b43" };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", width: "m", height: "m", mass: "kg", bedLength: "m", handleHeight: "m", handleSpread: "m",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 2, width: 0.6, height: 0.5, mass: 60, bedLength: 1.8, handleHeight: 0.9, handleSpread: 0.6,
  };
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly kind?: Kind;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDraggedPart(params, { colors: COLORS, reference: REFERENCE });
  }
}