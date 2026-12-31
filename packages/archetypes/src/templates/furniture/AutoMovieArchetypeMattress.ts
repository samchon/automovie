import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareMattressPart } from "../../internal/templates/mattress/declareMattressPart";

/** Constructs a loose mattress with a UK catalogue footprint. */
export namespace AutoMovieArchetypeMattress {
  export type Dimension = "length" | "mass" | "thickness" | "width";
  export type Affordance = "leftSide" | "rightSide" | "top" | "frontLeftGrip" | "frontRightGrip";
  export interface IPartParams {
    readonly width?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly length?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly thickness?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly footLift?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly size?: "single" | "double";
    readonly mass?: number;
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export interface IParams extends Record<string, unknown> { readonly detail?: "low" | "high"; readonly color?: string; }
  export const REFERENCE = { mass: 20, thickness: 0.2 } as const;

  /** Declare a mattress as a part whose ports and sites carry the names of {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMattressPart(params);
  }
}
