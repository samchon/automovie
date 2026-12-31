import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareRailPlatformPart } from "../../internal/templates/railPlatform/declareRailPlatformPart";

/** A station platform beside a rail vehicle. */
export namespace AutoMovieArchetypeRailPlatform {
  export type Affordance = "platform" | "platformEdge";
  export type Dimension = "vehicleWidth" | "gap" | "height" | "length" | "depth" | "strip" | "density";
  export type Colored = "strip" | "deck";
  export const COLORS: Readonly<Record<Colored, string>> = {
    strip: "#e4b63a",
    deck: "#a6a29b",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    vehicleWidth: "m", gap: "m", height: "m", length: "m", depth: "m", strip: "m",
    density: "kg/m3",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    vehicleWidth: 2.65, gap: 0.075, height: 1.016, length: 22.86, depth: 3.3528,
    strip: 0.3048, density: 2400,
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRailPlatformPart(params, { colors: COLORS, reference: REFERENCE });
  }
}