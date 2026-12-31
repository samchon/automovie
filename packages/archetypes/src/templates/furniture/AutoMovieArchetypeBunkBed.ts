import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareBunkBedPart } from "../../internal/templates/bunk-bed/declareBunkBedPart";

/** Constructs two stacked mattress surfaces with upper guards and a ladder. */
export namespace AutoMovieArchetypeBunkBed {
  export type Dimension =
    | "clearance"
    | "gap"
    | "height"
    | "length"
    | "mass"
    | "overallLength"
    | "overallWidth"
    | "thickness"
    | "width";

  export type Affordance =
    | "frontLeftGrip"
    | "frontRightGrip"
    | "guardGrip"
    | "ladderGrip"
    | `rung${number}`
    | "leftSide"
    | "rearLeftGrip"
    | "rearRightGrip"
    | "rightSide"
    | "top"
    | "upperTop";

  export interface IBuild {
    readonly post: number;
    readonly bar: number;
    readonly base: number;
    readonly guardMattress: number;
    readonly guardRise: number;
    readonly guardGap: number;
    readonly rung: number;
    readonly rungSpacing: number;
    readonly gripSide: number;
    readonly gripEnd: number;
    readonly mattressDensity: number;
  }

  export type Colored = "frame" | "mattress";

  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly rungs?: number;
    readonly mass?: number;
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    readonly build?: Readonly<Partial<Omit<IBuild, "mattressDensity">>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  export interface IParams
    extends Partial<Record<Dimension, number>> {
    readonly id?: string;
    readonly detail?: "low" | "high";
    readonly sizes?: "published" | "specimen";
    readonly build?: Partial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  export const BUILD: Readonly<IBuild> = {
    post: 0.05,
    bar: 0.03,
    base: 0.03,
    guardMattress: 0.19,
    guardRise: 0.13,
    guardGap: 0.38,
    rung: 0.03,
    rungSpacing: 0.3,
    gripSide: 0.03,
    gripEnd: 0.15,
    mattressDensity: 0.3,
  };
  export const COLORS: Readonly<Record<Colored, string>> = { frame: "#c8a77a", mattress: "#d9cfae" };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", length: "m", height: "m", thickness: "m", overallLength: "m", overallWidth: "m",
    gap: "m", clearance: "m", mass: "kg",
  };
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {};
  export const REFERENCE = { mass: 55, thickness: 0.15 } as const;

  /** Declare a bunk bed as a part whose ports and sites carry the names of {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBunkBedPart(params);
  }
}
