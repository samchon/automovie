import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareDrumstickPart } from "../../internal/templates/drumstick/declareDrumstickPart";

/** Constructs a wooden drumstick. */
export namespace AutoMovieArchetypeDrumstick {
  /** The authored color of a drumstick, bare hickory's. */
  export const COLOR: string = "#d6b88e";

  /** The affordance ids. */
  export type Affordance = "grip" | "face";

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    bead: 0.009,
    grip: 0.105,
    shaftFraction: 0.8,
    neckRatio: 0.55,
    mass: 0.05,
  } as const;

  /** What differs from the reference stick. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<"length" | "diameter" | "bead" | "grip" | "shaftFraction", PartMeasure>>
    > {
    readonly neckRatio?: number;
    readonly kg?: number;
  }

  /** A drumstick as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDrumstickPart(params);
  }
}
