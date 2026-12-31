import type { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { IAutoMovieGarmentDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { declareFootwear } from "../../internal/templates/garments/AutoMovieArchetypeFootwear/garment-footwear/declareFootwear";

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
    readonly sole?: IAutoMovieGarmentDeclaration.IPiece["fabric"];
    readonly counter?: IAutoMovieGarmentDeclaration.IPiece["fabric"];
    readonly allowance: number;
    readonly density: number;
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    readonly spacing?: number;
    /** Join the quarters along `left.throat` and `right.throat`. */
    readonly fastenings?: readonly AutoMovieArchetypeGarmentPiece.IPart[];
    /** Passage through `mouth` with the measured throat aperture and fastening state. */
    readonly passages?: IAutoMovieGarmentDeclaration["passages"];
  }

  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams,
  ): IAutoMovieGarmentDeclaration {
    return declareFootwear(location, params);
  }
}
