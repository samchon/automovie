import { SOIL_BLOCK_REFERENCE } from "../../internal/templates/soilBlock/SOIL_BLOCK_REFERENCE";
import { SOIL_BLOCK_COLOR } from "../../internal/templates/soilBlock/SOIL_BLOCK_COLOR";
import { SOIL_BLOCK_BUILD } from "../../internal/templates/soilBlock/SOIL_BLOCK_BUILD";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareSoilBlockPart } from "../../internal/templates/soilBlock/declareSoilBlockPart";

/** One block of loose soil that can be taken out of the ground. */
export namespace AutoMovieArchetypeSoilBlock {
  /** A number or an expression over the enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Estimated bulk density of loose soil, kilograms per cubic metre. */
  export const BUILD = SOIL_BLOCK_BUILD;

  /** Color of loose soil, `#rrggbb`. */
  export const COLOR = SOIL_BLOCK_COLOR;

  /** Default sizes of one block of loose soil, metres. */
  export const REFERENCE = SOIL_BLOCK_REFERENCE;

  /** What differs from the reference block. */
  export interface IPartParams {
    readonly width?: Measure;
    readonly height?: Measure;
    readonly depth?: Measure;
    readonly kg?: Measure;
    readonly densityKgPerM3?: Measure;
    readonly material?: string;
    readonly color?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare one block of loose soil with a `base` port and a released soil joint. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSoilBlockPart(params);
  }
}
