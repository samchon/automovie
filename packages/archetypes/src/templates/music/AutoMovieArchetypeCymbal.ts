import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCymbalPart } from "../../internal/templates/cymbal/declareCymbalPart";

/** Constructs a suspended cymbal on its stand. */
export namespace AutoMovieArchetypeCymbal {
  /** The affordance ids. */
  export type Affordance = "edge" | "bell" | "tilt";

  /** What is coloured. */
  export type Colored = "plate" | "felt" | "stand";

  /** The colour of each, where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    plate: "#c9a84c",
    felt: "#3a3d42",
    stand: "#b9bcc2",
  };

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** A size that {@link part} takes. */
  export type PartDimension =
    | Exclude<keyof typeof REFERENCE, "mass">
    | "diameter"
    | "felt"
    | "feltRadius"
    | "tilt";

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    height: 0.85,
    thickness: 0.002,
    joint: 0.18,
    leg: 0.009,
    bellRadius: 0.055,
    bellRise: 0.022,
    mastRadius: 0.011,
    reach: 0.25,
    mass: 3,
  } as const;

  /** What differs from the reference cymbal. */
  export interface IPartParams extends Readonly<Partial<Record<PartDimension, PartMeasure>>> {
    readonly kg?: number;
  }

  /** A cymbal on its stand as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCymbalPart(params);
  }
}
