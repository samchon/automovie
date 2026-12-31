import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declarePlatformBedPart } from "../../internal/templates/platform-bed/declarePlatformBedPart";

/** A platform bed on a base with a headboard and optional feet. */
export namespace AutoMovieArchetypePlatformBed {
  export type Kind = "single" | "double";
  export type Dimension = "width" | "length" | "height" | "thickness" | "footHeight" | "mass";
  export type Affordance = "leftSide" | "rightSide" | "top" | "frontLeftGrip" | "frontRightGrip" | "rearLeftGrip" | "rearRightGrip";
  export interface IPartParams {
    readonly kind?: Kind;
    readonly width?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly length?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly height?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly thickness?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly footHeight?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly mass?: number;
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    readonly build?: Readonly<Record<string, number>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export interface IParams extends Record<string, unknown> { readonly detail?: "low" | "high"; }
  export const KINDS: readonly Kind[] = ["single", "double"];
  export const CHOICES = { kind: KINDS } as const;
  export const BUILD = {
    headboardRise: 0.4, headboardThickness: 0.04, footRadius: 0.03, footInset: 0.07,
    gripInset: 0.17, sideBoard: 0.03, sideBoardDrop: 0.04, handRoom: 0.05,
    leastBase: 0.05, baseDensity: 0.3, mattressDensity: 0.3,
  } as const;
  export const COLORS: Readonly<Record<"frame" | "mattress", string>> = { frame: "#8a6a4a", mattress: "#d9cfae" };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", length: "m", height: "m", thickness: "m", footHeight: "m", mass: "kg",
  };
  export const BANDS = { single: {}, double: {} } as const;
  export const REFERENCE = { single: { mass: 40, thickness: 0.2 }, double: { mass: 60, thickness: 0.2 } } as const;

  /** Declare a platform bed as a part whose sites and ports carry the names of {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePlatformBedPart(params);
  }
}
