import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import { declareHandwear } from "../../internal/garment-handwear/declareHandwear";

/** Palm and back with an inset thumb and tapered fourchettes between digit faces. */
export namespace AutoMovieArchetypeHandwear {
  export interface IDigit {
    /** Flat width across the root, in metres. */
    readonly width: number;
    /** Seam length from base to tip, in metres. */
    readonly length: number;
    /** Widest part of each side gusset. */
    readonly gusset: number;

    /** From the digit's first joint in the hand to the base of its stall, in metres. Defaults to zero. */
    readonly root?: number;
  }

  export interface IParams {
    readonly kind: "full" | "mitten" | "fingerless";
    readonly side: "left" | "right";
    /** Wrist to finger roots. */
    readonly palm: number;
    /** Distance from wrist to the lower thumb root. */
    readonly thumbBase: number;
    readonly thumb: IDigit;
    /** Index through little finger, or one shared pouch for a mitten. */
    readonly fingers: readonly IDigit[];
    readonly allowance: number;
    readonly density: number;
    readonly fabric?: D["fabric"];
    readonly spacing?: number;
  }

  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams,
  ): D {
    return declareHandwear(location, params);
  }
}
