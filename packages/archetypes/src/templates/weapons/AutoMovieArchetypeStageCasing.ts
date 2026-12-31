import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCasingPart } from "../../../internal/templates/weapons/declareCasingPart";

/** A spent cartridge casing with rim, body, shoulder, neck and mouth. */
export namespace AutoMovieArchetypeStageCasing {
  export type Affordance = "grip" | "mouth";
  export type Dimension =
    | "length" | "diameter" | "base" | "shoulder" | "neck" | "neckLength"
    | "shoulderLength" | "lip" | "groove" | "grooveLength" | "head" | "wall" | "mass";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", diameter: "m", base: "m", shoulder: "m", neck: "m", neckLength: "m",
    shoulderLength: "m", lip: "m", groove: "m", grooveLength: "m", head: "m", wall: "m", mass: "kg",
  };
  export const REFERENCE = {
    shoulder: 0.0112, neckLength: 0.0095, shoulderLength: 0.0045, lip: 0.0012,
    groove: 0.0104, grooveLength: 0.0009, head: 0.005, wall: 0.0004, mass: 0.013,
    length: 0.0633, diameter: 0.01204,
  } as const;
  export type Colored = "rim" | "body";
  export const COLORS: Readonly<Record<Colored, string>> = { rim: "#b8913a", body: "#c9a24a" };
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly diameter?: PartMeasure;
    readonly base?: PartMeasure;
    readonly shoulder?: PartMeasure;
    readonly neck?: PartMeasure;
    readonly neckLength?: PartMeasure;
    readonly shoulderLength?: PartMeasure;
    readonly lip?: PartMeasure;
    readonly groove?: PartMeasure;
    readonly grooveLength?: PartMeasure;
    readonly head?: PartMeasure;
    readonly wall?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a casing standing on its rim with grip and mouth places. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCasingPart(params);
  }
}
