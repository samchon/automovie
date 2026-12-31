import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareCribPart } from "../../internal/templates/crib/declareCribPart";

/** Constructs an enclosed crib with a mattress surface and graspable side rails. */
export namespace AutoMovieArchetypeCrib {
  export type Dimension = "height" | "length" | "mass" | "rail" | "thickness" | "width";
  export type Affordance =
    | "frontLeftGrip" | "frontRightGrip" | "leftRailGrip"
    | "rearLeftGrip" | "rearRightGrip" | "rightRailGrip" | "top";
  export type Colored = "frame" | "mattress";
  export interface IPartParams {
    readonly width?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly length?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly height?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly rail?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly thickness?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly mass?: number;
    readonly sideSlats?: number;
    readonly endSlats?: number;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export interface IParams extends Record<string, unknown> { readonly detail?: "low" | "high"; }
  export const BUILD = { slat: 0.02, bar: 0.03, post: 0.05, deck: 0.02, slatGap: 0.06, gripInset: 0.1, mattressDensity: 0.3 };
  export const COLORS: Readonly<Record<Colored, string>> = { frame: "#c9cdd2", mattress: "#d9cfae" };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m", length: "m", rail: "m", thickness: "m", width: "m", mass: "kg",
  };
  export const BANDS = {} as const;
  export const REFERENCE = { mass: 25 } as const;

  /** Declare a crib as a part whose ports and sites carry the names of {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCribPart(params);
  }
}
