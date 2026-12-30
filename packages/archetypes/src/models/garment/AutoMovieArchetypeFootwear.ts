import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import { declareFootwear } from "../../internal/garment-footwear/declareFootwear";
import type { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";

/** Soft box-toed footwear sewn from a flat sole, quarters, toe, vamp, tongue and counter. */
export namespace AutoMovieArchetypeFootwear {
  export interface IParams {
    /** Sole dimensions from heel to toe and across, in metres. */
    readonly length: number;
    readonly width: number;
    /** Depth of the upper above the sole. */
    readonly height: number;
    /** Closed length over the toes. */
    readonly vamp: number;
    /** From the edge of the vamp toward the heel. */
    readonly tongue: number;
    readonly sole?: D.IPiece["fabric"];
    readonly counter?: D.IPiece["fabric"];
    readonly allowance: number;
    readonly density: number;
    readonly fabric?: D["fabric"];
    readonly spacing?: number;
    /** Join the quarters along `left.throat` and `right.throat`. */
    readonly fastenings?: readonly G.IPart[];
    /** Passage through `mouth` with the measured throat aperture and fastening state. */
    readonly passages?: D["passages"];
  }

  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams,
  ): D {
    return declareFootwear(location, params);
  }
}
