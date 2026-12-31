import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareSoilBlockPart } from "../../internal/nature-parts/declareSoilBlockPart";

/** One block of loose soil that can be taken out of the ground. */
export namespace AutoMovieArchetypeSoilBlock {
  /** A number or an expression over the enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Estimated bulk density of loose soil, kilograms per cubic metre. */
  export const BUILD = {
    densityKgPerM3: 1400,
    source: "Estimate: loose soil bulk density.",
  } as const;

  /** Color of loose soil, `#rrggbb`. */
  export const COLOR = "#4a3527";

  /** Default sizes of one block of loose soil, metres. */
  export const REFERENCE = {
    width: 0.5,
    height: 0.25,
    depth: 0.5,
  } as const;

  /** What differs from the reference block. */
  export interface IPartParams {
    readonly width?: Measure;
    readonly height?: Measure;
    readonly depth?: Measure;
    /** Measured mass of the block, kilograms; by bulk density when absent. */
    readonly kg?: Measure;
    /** Bulk density, kilograms per cubic metre; {@link BUILD} when absent. */
    readonly densityKgPerM3?: Measure;
    /** Contact material; stone when absent. */
    readonly material?: string;
    /** Color as `#rrggbb`; {@link COLOR} when absent. */
    readonly color?: string;
    /** Surface in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare one block of loose soil with a `base` port and a released soil joint. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSoilBlockPart(params, REFERENCE);
  }
}
