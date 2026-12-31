import type { IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartSurface, IAutoMoviePartUse } from "@automovie/interface";

import { declareShearBlade } from "../../../internal/templates/shear/declareShearBlade";
import { declareShearPart } from "../../../internal/templates/shear/declareShearPart";
import { declareShearRingHandle } from "../../../internal/templates/shear/declareShearRingHandle";

/** Blades, open finger rings and the shears that join two of each on one pivot. */
export namespace AutoMovieArchetypeShear {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a blade or a handle is made of. */
  export type Matter = "steel" | "aluminium" | "wood" | "plastic";

  /** An open ring for a finger. */
  export interface IRingHandleParams {
    readonly ringBore: Measure;
    readonly rimWidth: Measure;
    readonly rimHeight?: Measure;
    readonly kg?: Measure;
    readonly matter?: Matter;
    readonly holds?: IAutoMoviePartSurface["holds"];
    readonly gripMatter?: Matter;
  }

  /** One blade with the shank that crosses the pivot to its handle. */
  export interface IBladeParams {
    readonly bladeLength: Measure;
    readonly bladeWidth: Measure;
    readonly thickness: Measure;
    readonly shankLength: Measure;
    readonly handleOffset: Measure;
    readonly overlap?: Measure;
    readonly kg?: Measure;
    readonly matter?: Matter;
    readonly pivotSide: "top" | "bottom";
    readonly handedness?: "right" | "left";
  }

  /** Two blades and two handles on one screw. */
  export interface IParams {
    readonly bladeLength: Measure;
    readonly bladeWidth: Measure;
    readonly thickness: Measure;
    readonly shankLength: Measure;
    readonly handleOffset?: Measure;
    readonly overlap?: Measure;
    readonly screw?: Measure;
    readonly ringBore: Measure;
    readonly rimWidth: Measure;
    readonly rimHeight?: Measure;
    readonly opening: Measure;
    readonly handedness?: "right" | "left";
    readonly bladeMatter?: Matter;
    readonly handleMatter?: Matter;
    readonly lowerBlade?: IAutoMoviePart | IAutoMoviePartUse;
    readonly upperBlade?: IAutoMoviePart | IAutoMoviePartUse;
    readonly fingerHandle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly thumbHandle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly kg?: number;
  }

  /** Declare a level ring behind the origin, open for a finger along `Y`. */
  export function ringHandle(params: IRingHandleParams): IAutoMoviePartAssembly {
    return declareShearRingHandle(params);
  }

  /** Declare one flat blade toward `+Z` with its shank toward `-Z`. */
  export function blade(params: IBladeParams): IAutoMoviePartAssembly {
    return declareShearBlade(params);
  }

  /** Declare shears lying flat and shut with the pivot at the origin. */
  export function part(params: IParams): IAutoMoviePartAssembly {
    return declareShearPart(params);
  }
}
